/* ================= market data adapter (Session 1, step 4) =================
   Every page reads prices from LIVE. This file is the only place that decides where LIVE comes from:
     1. "trinity"  : POST {AI_ENDPOINT}/market. The Worker holds the Trinity API URL and key (never in this page),
                     calls Trinity, and maps the answer to the contract below.
     2. "snapshot" : the numbers saved in 08-data-market.js (SET 10 Nov 2569 16:14, gold announcement no. 13).
   If the API is not configured, slow (5 s), down, or sends data that fails the checks, the app keeps the snapshot
   and says so. No page has to change when the real API arrives.

   Contract v1 (what the Worker must return):
   { "v":1, "source":"Trinity", "asof":"2026-11-28T16:14:00+07:00",
     "quotes": { "CPALL": { "last":47.25, "change":1.00, "changePct":2.16, "value":3233, "pe":13.52, "dy":3.57 }, ... },
     "gold":   { "buy":64650, "sell":64850, "asof":"2026-11-28T16:02:00+07:00", "no":13 } }        // gold optional

   Test without a real API (same snapshot numbers, only the path changes; nothing is invented):
     ?api=mock      reshapes the snapshot into the contract and sends it through the adapter
     ?api=mock-bad  the same, with three broken quotes, to show the checks rejecting them */
const MARKET_TIMEOUT = 5000;
const SNAPSHOT = {asof:LIVE.asof, th:JSON.parse(JSON.stringify(LIVE.th)), gold:{...LIVE.gold}};
state.mdata = {mode:'snapshot', status:'idle', note:'', rejected:[], at:null};

/* the checks: a quote is used only if it is a known ticker, a positive finite price and a move inside SET's ±30% limit */
function checkContract(d){
  const bad = [], good = {};
  if (!d || d.v !== 1 || typeof d.quotes !== 'object') return {ok:false, why:'รูปแบบข้อมูลไม่ตรงสัญญา v1'};
  const t = Date.parse(d.asof);
  if (!Number.isFinite(t)) return {ok:false, why:'ไม่มีเวลาของข้อมูล (asof)'};
  if (t > Date.now() + 864e5) return {ok:false, why:'เวลาของข้อมูลอยู่ในอนาคต'};
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  Object.entries(d.quotes).forEach(([tk, q]) => {
    const why = !LIVE.th[tk] ? 'ไม่ใช่หุ้นที่แอปรู้จัก' : !q || !fin(q.last) || q.last <= 0 ? 'ราคาไม่ใช่ตัวเลขบวก'
      : !fin(q.changePct) || Math.abs(q.changePct) > 30 ? 'เปลี่ยนเกินกรอบ ±30% ของตลาด' : '';
    if (why) bad.push([tk, why]); else good[tk] = q;
  });
  const n = Object.keys(good).length;
  if (!n || bad.length > n) return {ok:false, why:'ข้อมูลเสียเกินครึ่ง จึงไม่ใช้ทั้งชุด', bad};
  let gold = null;
  if (d.gold){ const g = d.gold; if (fin(g.buy) && fin(g.sell) && g.buy > 0 && g.sell >= g.buy) gold = g; else bad.push(['ทองคำ', 'ราคาซื้อขายไม่สมเหตุสมผล']); }
  return {ok:true, quotes:good, gold, bad, asof:t};
}
const thTime = ms => new Date(ms).toLocaleString('th-TH', {day:'numeric', month:'short', year:'2-digit', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Bangkok'}).replace(',', '');
function applyContract(r, source){
  Object.entries(r.quotes).forEach(([tk, q]) => {
    const o = LIVE.th[tk];
    o.l = q.last; o.c = Number.isFinite(q.change) ? q.change : o.c; o.p = q.changePct;
    ['value', 'pe', 'dy'].forEach((k, i) => { if (Number.isFinite(q[k])) o[['v', 'pe', 'dy'][i]] = q[k]; });
  });
  if (r.gold){ const g = LIVE.gold; g.barBuy = r.gold.buy; g.barSell = r.gold.sell; if (r.gold.no) g.no = r.gold.no; if (Date.parse(r.gold.asof)) g.t = thTime(Date.parse(r.gold.asof)); }
  LIVE.asof = thTime(r.asof);
  Object.values(IPOS).forEach(s => { const q = LIVE.th[s.ticker]; if (q) s.simPrice = q.l; });
  state.mdata = {mode:source, status:'ok', note:`ใช้ราคาจาก ${source === 'trinity' ? 'Trinity API' : 'API จำลอง (ตัวเลขชุดสแนปช็อต)'} ${Object.keys(r.quotes).length} ตัว`, rejected:r.bad, at:Date.now()};
}
function restoreSnapshot(note){
  LIVE.asof = SNAPSHOT.asof; Object.entries(SNAPSHOT.th).forEach(([k, v]) => Object.assign(LIVE.th[k], v)); Object.assign(LIVE.gold, SNAPSHOT.gold);
  Object.values(IPOS).forEach(s => { const q = LIVE.th[s.ticker]; if (q) s.simPrice = q.l; });
  state.mdata = {mode:'snapshot', status:note ? 'fallback' : 'idle', note:note || '', rejected:state.mdata.rejected || [], at:Date.now()};
}
function mockContract(broken){
  const quotes = {};
  Object.entries(SNAPSHOT.th).forEach(([tk, q]) => { quotes[tk] = {last:q.l, change:q.c, changePct:q.p, value:q.v, pe:q.pe, dy:q.dy}; });
  if (broken){ quotes.CBG.last = -5; quotes.OSP.changePct = 48; quotes.XYZ = {last:10, changePct:1}; }
  return {v:1, source:'mock', asof:'2026-11-10T16:14:00+07:00', quotes, gold:{buy:SNAPSHOT.gold.barBuy, sell:SNAPSHOT.gold.barSell, asof:'2026-11-10T16:02:00+07:00', no:SNAPSHOT.gold.no}};
}
async function refreshMarket(){
  const mode = new URLSearchParams(location.search).get('api');
  state.mdata = {...state.mdata, status:'loading'};
  try {
    let d, source = 'trinity';
    if (mode === 'mock' || mode === 'mock-bad'){ d = mockContract(mode === 'mock-bad'); source = 'mock'; }
    else {
      if (typeof AI_ENDPOINT === 'undefined' || !AI_ENDPOINT) throw new Error('ยังไม่ได้ตั้ง Worker');
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), MARKET_TIMEOUT);
      const res = await fetch(AI_ENDPOINT.replace(/\/+$/, '') + '/market', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({tickers:Object.keys(LIVE.th), gold:true}), signal:ctl.signal}).finally(() => clearTimeout(tm));
      if (res.status === 501 || res.status === 400) throw new Error('ยังไม่ได้ต่อ Trinity API');
      if (!res.ok) throw new Error('API ตอบกลับ ' + res.status);
      d = await res.json();
    }
    const r = checkContract(d);
    if (!r.ok){ state.mdata.rejected = r.bad || []; throw new Error(r.why); }
    applyContract(r, source);
  } catch(e){
    restoreSnapshot(e.name === 'AbortError' ? 'API ช้าเกิน 5 วินาที' : e instanceof TypeError ? 'เชื่อมต่อ API ไม่ได้' : e.message);
  }
  if (!['buy', 'fundbuy', 'goldbuy', 'quiz'].includes(state.screen)) rerender(true);
}
/* one line every price label can use */
function srcLine(){
  const m = state.mdata;
  return m.mode === 'snapshot' ? `ราคา ณ ${LIVE.asof} · สแนปช็อตจาก SET ไม่ใช่เรียลไทม์` : `ราคา ณ ${LIVE.asof} · ${m.mode === 'trinity' ? 'จาก Trinity API' : 'ทดสอบผ่าน API จำลอง'}`;
}
function dataSourceHTML(){
  const m = state.mdata, live = m.mode !== 'snapshot';
  return `<div class="card dsrc">
    <div class="dtop"><b>แหล่งข้อมูลราคา</b><span class="chip ${live ? 'c-good' : 'c-info'}">${m.status === 'loading' ? 'กำลังตรวจ…' : m.mode === 'trinity' ? 'Trinity API' : m.mode === 'mock' ? 'API จำลอง' : 'สแนปช็อต'}</span></div>
    <p class="small" style="margin:6px 0 0">${live ? esc(m.note) : `ใช้ราคาที่บันทึกไว้ ณ ${SNAPSHOT.asof}${m.note ? ` เพราะ ${esc(m.note)}` : ''}`}</p>
    ${m.rejected.length ? `<p class="small" style="margin:8px 0 0;color:var(--crit)">ไม่ใช้ ${m.rejected.length} รายการที่ไม่ผ่านการตรวจ (ตัวนั้นใช้ราคาสแนปช็อตแทน): ${m.rejected.map(([k, w]) => `${esc(k)} (${esc(w)})`).join(', ')}</p>` : ''}
    <p class="small muted" style="margin:8px 0 0">ทุกราคาผ่านการตรวจก่อนใช้: ต้องเป็นหุ้นที่แอปรู้จัก ราคาเป็นบวก และเปลี่ยนไม่เกินกรอบ ±30% ของตลาด ถ้า API ช้าเกิน 5 วินาทีหรือข้อมูลเสีย แอปจะกลับไปใช้สแนปช็อตเอง</p>
    <button class="ghostbtn" type="button" data-mrefresh style="margin-top:10px;width:100%">ตรวจข้อมูลใหม่</button></div>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-mrefresh]')){ toast('กำลังตรวจแหล่งข้อมูล…'); refreshMarket().then(() => toast(state.mdata.mode === 'snapshot' ? 'ใช้สแนปช็อต: ' + (state.mdata.note || 'ยังไม่ได้ต่อ API') : state.mdata.note)); } });
refreshMarket();
