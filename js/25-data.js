/* ================= market data layer (one switch: demo mock / local SETSMART CSV / Trinity API) =================
   Public demo (github.io): always uses clearly fictional round numbers labeled "ข้อมูลจำลองสำหรับเดโม".
   Local team mode (localhost + local-data/*.csv): reads the organizer's SET100 CSV and computes 1Y swing checks.
   Future live mode (?api=trinity or live worker): calls AI_ENDPOINT + /market and validates every quote. */
const MARKET_TIMEOUT = 5000;
const LOCAL_CSV_PATH = 'local-data/SET100_EOD_2024-12-02_2026-11-30.csv';
const THAI_MONTHS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const SNAPSHOT = {
  asof:LIVE.asof, bondAsof:LIVE.bondAsof, usAsof:LIVE.usAsof,
  idx:JSON.parse(JSON.stringify(LIVE.idx)),
  th:JSON.parse(JSON.stringify(LIVE.th)),
  names:{...LIVE.names},
  gain:JSON.parse(JSON.stringify(LIVE.gain)),
  lose:JSON.parse(JSON.stringify(LIVE.lose)),
  val:JSON.parse(JSON.stringify(LIVE.val)),
  gold:{...LIVE.gold},
  curve:JSON.parse(JSON.stringify(LIVE.curve)),
  bonds:JSON.parse(JSON.stringify(LIVE.bonds)),
  us:JSON.parse(JSON.stringify(LIVE.us)),
  usIdx:JSON.parse(JSON.stringify(LIVE.usIdx))
};
state.mdata = {mode:'demo', status:'ok', note:'ใช้ข้อมูลจำลองสำหรับเดโม (เลขกลมสมมติ)', rejected:[], at:Date.now()};

function isLocalHost(){ return ['localhost', '127.0.0.1'].includes(location.hostname); }
function isMockData(){ return !state.mdata || state.mdata.mode === 'demo' || state.mdata.mode === 'mock' || state.mdata.mode === 'snapshot'; }
function isStockMock(sym){
  if (isMockData()) return true;
  if (state.mdata.mode === 'local') return !(LIVE.th[sym] && LIVE.th[sym].sim === false);
  return false;
}
function priceNote(sym){
  if (sym ? isStockMock(sym) : isMockData()) return 'ราคาจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง';
  return state.mdata.mode === 'local' ? `ข้อมูลจริง SETSMART ณ ${LIVE.asof} · ใช้ภายในทีม` : `ราคา ณ ${LIVE.asof} · จาก Trinity API`;
}
function thaiShortDate(iso){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return String(iso || '');
  const be = (parseInt(m[1], 10) + 543) % 100;
  return `${parseInt(m[3], 10)} ${THAI_MONTHS[parseInt(m[2], 10) - 1]} ${String(be).padStart(2, '0')}`;
}
function resetSwingChecks(){
  Object.values(IPOS).forEach(s => {
    s.low52 = null;
    s.checks.swing = 'na';
    s.signals = s.signals.filter(sg => sg.key !== 'swing');
  });
}
function syncDemoSimPrices(){
  Object.values(IPOS).forEach(s => { const q = LIVE.th[s.ticker]; if (q) s.simPrice = q.l; });
}
function updateDemoBar(){
  const el = document.getElementById('demobar'); if (!el) return;
  const local = state.mdata && state.mdata.mode === 'local';
  const tr = state.mdata && state.mdata.mode === 'trinity';
  el.textContent = local ? 'ข้อมูลจริง SETSMART · ใช้ภายในทีม (เฉพาะหุ้นไทย)' : tr ? 'ข้อมูลตลาดจาก Trinity API' : 'ข้อมูลจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง';
  el.classList.toggle('is-local', !!local);
}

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
    o.sim = source === 'mock';
    ['value', 'pe', 'dy'].forEach((k, i) => { if (Number.isFinite(q[k])) o[['v', 'pe', 'dy'][i]] = q[k]; });
  });
  if (r.gold){ const g = LIVE.gold; g.barBuy = r.gold.buy; g.barSell = r.gold.sell; g.sim = source === 'mock'; if (r.gold.no) g.no = r.gold.no; if (Date.parse(r.gold.asof)) g.t = thTime(Date.parse(r.gold.asof)); }
  LIVE.asof = source === 'mock' ? 'ข้อมูลจำลองสำหรับเดโม (ทดสอบสัญญา)' : thTime(r.asof);
  syncDemoSimPrices();
  state.mdata = {mode:source, status:'ok', note: source === 'trinity' ? `ใช้ราคาจาก Trinity API ${Object.keys(r.quotes).length} ตัว` : `ทดสอบสัญญาข้อมูลจำลอง ${Object.keys(r.quotes).length} ตัว`, rejected:r.bad, at:Date.now()};
  updateDemoBar();
}
function restoreSnapshot(note, mode){
  LIVE.asof = SNAPSHOT.asof; LIVE.bondAsof = SNAPSHOT.bondAsof; LIVE.usAsof = SNAPSHOT.usAsof;
  LIVE.idx = JSON.parse(JSON.stringify(SNAPSHOT.idx));
  LIVE.names = {...SNAPSHOT.names};
  Object.keys(LIVE.th).forEach(k => { if (!SNAPSHOT.th[k]) delete LIVE.th[k]; });
  Object.entries(SNAPSHOT.th).forEach(([k, v]) => { LIVE.th[k] = {...v}; });
  LIVE.gain = JSON.parse(JSON.stringify(SNAPSHOT.gain));
  LIVE.lose = JSON.parse(JSON.stringify(SNAPSHOT.lose));
  LIVE.val = JSON.parse(JSON.stringify(SNAPSHOT.val));
  LIVE.gold = {...SNAPSHOT.gold};
  LIVE.curve = JSON.parse(JSON.stringify(SNAPSHOT.curve));
  LIVE.bonds = JSON.parse(JSON.stringify(SNAPSHOT.bonds));
  LIVE.us = JSON.parse(JSON.stringify(SNAPSHOT.us));
  LIVE.usIdx = JSON.parse(JSON.stringify(SNAPSHOT.usIdx));
  delete LIVE.hist;
  resetSwingChecks();
  syncDemoSimPrices();
  state.mdata = {mode:mode || 'demo', status:note ? 'fallback' : 'ok', note:note || 'ใช้ข้อมูลจำลองสำหรับเดโม (เลขกลมสมมติ)', rejected:state.mdata.rejected || [], at:Date.now()};
  updateDemoBar();
}
function mockContract(broken){
  const quotes = {};
  Object.entries(SNAPSHOT.th).forEach(([tk, q]) => { quotes[tk] = {last:q.l, change:q.c, changePct:q.p, value:q.v, pe:q.pe, dy:q.dy}; });
  if (broken){ quotes.CBG.last = -5; quotes.OSP.changePct = 48; quotes.XYZ = {last:10, changePct:1}; }
  return {v:1, source:'mock', asof:'2026-11-30T16:14:00+07:00', quotes, gold:{buy:SNAPSHOT.gold.barBuy, sell:SNAPSHOT.gold.barSell, asof:'2026-11-30T16:02:00+07:00', no:SNAPSHOT.gold.no}};
}

/* parse organizer's SET100 EOD CSV (filtered by totalVolume > 0, latest date + 1Y swing check) */
function applyLocalCsv(text){
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error('ไฟล์ CSV ว่าง');
  const head = lines[0].split(',').map(s => s.trim()), col = k => head.indexOf(k);
  const iDate = col('date'), iSym = col('symbol'), iPrior = col('prior'), iHi = col('high'), iLo = col('low'),
        iClose = col('close'), iVol = col('totalVolume'), iVal = col('totalValue'), iPe = col('pe'), iDy = col('dividendYield');
  if ([iDate, iSym, iPrior, iHi, iLo, iClose, iVol, iVal].some(i => i < 0)) throw new Error('คอลัมน์ในไฟล์ CSV ไม่ครบ');

  const bySym = Object.create(null);
  let latestDate = '';
  for (let i = 1; i < lines.length; i++){
    const c = lines[i].split(',');
    if (c.length < 15) continue;
    const vol = parseFloat(c[iVol]);
    if (!(vol > 0)) continue;
    const d = c[iDate], sym = c[iSym];
    if (!d || !sym) continue;
    if (d > latestDate) latestDate = d;
    (bySym[sym] = bySym[sym] || []).push({
      d, prior:parseFloat(c[iPrior]), hi:parseFloat(c[iHi]), lo:parseFloat(c[iLo]),
      close:parseFloat(c[iClose]), val:parseFloat(c[iVal]) || 0,
      pe:iPe >= 0 && c[iPe] !== '' ? parseFloat(c[iPe]) : null,
      dy:iDy >= 0 && c[iDy] !== '' ? parseFloat(c[iDy]) : null
    });
  }
  if (!latestDate) throw new Error('ไม่พบข้อมูลซื้อขายใน CSV');

  const dt = new Date(latestDate + 'T00:00:00Z');
  dt.setUTCFullYear(dt.getUTCFullYear() - 1);
  dt.setUTCDate(dt.getUTCDate() + 1);
  const cutoff = dt.toISOString().slice(0, 10);
  const asof = thaiShortDate(latestDate);

  /* update known stocks present in SET100 CSV; stocks missing from SET100 (e.g. MAJOR) remain clearly marked mock */
  let updated = 0;
  Object.keys(SNAPSHOT.th).forEach(tk => {
    const arr = bySym[tk];
    if (!arr || !arr.length){ LIVE.th[tk] = {...SNAPSHOT.th[tk], sim:true}; return; }
    arr.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    const r = arr[arr.length - 1];
    const chg = Number.isFinite(r.prior) ? +(r.close - r.prior).toFixed(2) : 0;
    const pct = r.prior > 0 ? +((r.close - r.prior) / r.prior * 100).toFixed(2) : 0;
    LIVE.th[tk] = {
      l:r.close, c:chg, p:pct, v:+(r.val / 1e6).toFixed(2),
      dy:Number.isFinite(r.dy) && r.dy > 0 ? +r.dy.toFixed(2) : null,
      pe:Number.isFinite(r.pe) && r.pe > 0 ? +r.pe.toFixed(2) : null,
      sec:SNAPSHOT.th[tk].sec, sim:false, date:r.d
    };
    updated++;
  });

  /* build gain / lose / val movers from latest trading date across all SET100 symbols */
  const dayRows = [];
  Object.entries(bySym).forEach(([sym, arr]) => {
    const r = arr.find(x => x.d === latestDate);
    if (!r || !(r.prior > 0) || !(r.close > 0)) return;
    const pct = +((r.close - r.prior) / r.prior * 100).toFixed(2);
    dayRows.push({sym, close:r.close, pct, valM:+(r.val / 1e6).toFixed(0), pe:r.pe, dy:r.dy, chg:+(r.close - r.prior).toFixed(2)});
  });
  LIVE.gain = dayRows.slice().sort((a, b) => b.pct - a.pct).slice(0, 5).map(r => [r.sym, r.close, r.pct]);
  LIVE.lose = dayRows.slice().sort((a, b) => a.pct - b.pct).slice(0, 5).map(r => [r.sym, r.close, r.pct]);
  LIVE.val = dayRows.slice().sort((a, b) => b.valM - a.valM).slice(0, 5).map(r => [r.sym, r.close, r.pct, r.valM]);
  /* ensure quote pages for top movers have full fields in local mode */
  [...LIVE.gain, ...LIVE.lose, ...LIVE.val].forEach(([sym]) => {
    if (!LIVE.th[sym]){
      const r = dayRows.find(x => x.sym === sym);
      if (r) LIVE.th[sym] = {l:r.close, c:r.chg, p:r.pct, v:r.valM, dy:Number.isFinite(r.dy) && r.dy > 0 ? +r.dy.toFixed(2) : null, pe:Number.isFinite(r.pe) && r.pe > 0 ? +r.pe.toFixed(2) : null, sim:false};
    }
  });

  /* compute 1-year price swing check for every stock card in SET100 CSV */
  resetSwingChecks();
  Object.values(IPOS).forEach(s => {
    const arr = (bySym[s.ticker] || []).filter(x => x.d >= cutoff && x.d <= latestDate);
    if (arr.length < 20) return;
    let hi = -Infinity, lo = Infinity;
    arr.forEach(x => { if (x.hi > hi) hi = x.hi; if (x.lo < lo) lo = x.lo; });
    if (!(hi > 0) || !(lo > 0)) return;
    const drop = (hi - lo) / hi * 100;
    s.low52 = lo;
    const src = `ราคาสูงสุด-ต่ำสุดคำนวณจากข้อมูล SETSMART รายวันในเครื่อง (1 ปีล่าสุดถึง ${asof})`;
    if (drop >= 40){
      s.checks.swing = 'crit';
      s.signals.unshift({key:'swing', level:'crit', title:'ราคาเหวี่ยงแรงในรอบ 1 ปี', text:`ช่วง 1 ปีถึง ${asof} ราคาสูงสุด ${nf(hi)} บาท ต่ำสุด ${nf(lo)} บาท จุดต่ำสุดห่างจากจุดสูงสุดราว ${Math.round(drop)}% ถ้าซื้อตอนราคาสูง อาจติดลบมากได้ในเวลาไม่นาน`, src});
    } else if (drop >= 30){
      s.checks.swing = 'warn';
      s.signals.unshift({key:'swing', level:'warn', title:'ราคาแกว่งกว้างในรอบ 1 ปี', text:`ช่วง 1 ปีถึง ${asof} ราคาสูงสุด ${nf(hi)} บาท ต่ำสุด ${nf(lo)} บาท จุดต่ำสุดห่างจากจุดสูงสุดราว ${Math.round(drop)}%`, src});
    } else {
      s.checks.swing = 'ok';
    }
  });

  /* daily closes for the price chart (29-pricechart.js), stock cards only */
  LIVE.hist = {};
  Object.values(IPOS).forEach(s => { const arr = bySym[s.ticker]; if (arr && arr.length) LIVE.hist[s.ticker] = arr.filter(x => x.close > 0).map(x => ({d:x.d, v:x.close})); });
  LIVE.asof = asof;
  syncDemoSimPrices();
  state.mdata = {mode:'local', status:'ok', note:`ใช้ข้อมูลจริง SETSMART ในเครื่อง (${updated} หุ้น · ขาด MAJOR ที่อยู่นอก SET100 · ณ ${asof})`, rejected:[], at:Date.now()};
  updateDemoBar();
}

async function refreshMarket(){
  const mode = new URLSearchParams(location.search).get('api');
  state.mdata = {...state.mdata, status:'loading'};
  try {
    if (mode === 'mock' || mode === 'mock-bad'){
      const d = mockContract(mode === 'mock-bad');
      const r = checkContract(d);
      if (!r.ok){ state.mdata.rejected = r.bad || []; throw new Error(r.why); }
      applyContract(r, 'mock');
    } else if (mode === 'trinity'){
      if (typeof AI_ENDPOINT === 'undefined' || !AI_ENDPOINT) throw new Error('ยังไม่ได้ตั้ง Worker');
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), MARKET_TIMEOUT);
      const res = await fetch(AI_ENDPOINT.replace(/\/+$/, '') + '/market', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({tickers:Object.keys(LIVE.th), gold:true}), signal:ctl.signal}).finally(() => clearTimeout(tm));
      if (res.status === 501 || res.status === 400) throw new Error('ยังไม่ได้ต่อ Trinity API');
      if (!res.ok) throw new Error('API ตอบกลับ ' + res.status);
      const d = await res.json(), r = checkContract(d);
      if (!r.ok){ state.mdata.rejected = r.bad || []; throw new Error(r.why); }
      applyContract(r, 'trinity');
    } else if (isLocalHost() && mode !== 'demo'){
      const res = await fetch(LOCAL_CSV_PATH, {cache:'no-store'});
      if (!res.ok) throw new Error('ไม่พบไฟล์ CSV ใน local-data');
      const csv = await res.text();
      applyLocalCsv(csv);
    } else {
      restoreSnapshot('', 'demo');
    }
  } catch(e){
    const msg = e.name === 'AbortError' ? 'API ช้าเกิน 5 วินาที' : (mode === 'trinity' || mode === 'mock-bad') ? (e instanceof TypeError ? 'เชื่อมต่อ API ไม่ได้' : e.message) : '';
    restoreSnapshot(msg, 'demo');
  }
  if (!['buy', 'fundbuy', 'goldbuy', 'quiz'].includes(state.screen)) rerender(true);
}
/* one line every price label can use */
function srcLine(){
  const m = state.mdata;
  if (m.mode === 'local') return `ข้อมูลจริง SETSMART ณ ${LIVE.asof} · ใช้ภายในทีม (ทอง พันธบัตร หุ้นสหรัฐฯ ยังเป็นข้อมูลจำลอง)`;
  if (m.mode === 'trinity') return `ราคา ณ ${LIVE.asof} · จาก Trinity API`;
  if (m.mode === 'mock') return 'ข้อมูลจำลองสำหรับเดโม · ทดสอบสัญญาข้อมูล';
  return 'ข้อมูลจำลองสำหรับเดโม (เลขกลมสมมติ · P/E ยังไม่ผูกกำไรจริง)';
}
function dataSourceHTML(){
  const m = state.mdata, local = m.mode === 'local', tr = m.mode === 'trinity';
  const badge = m.status === 'loading' ? 'กำลังตรวจ…' : local ? 'ข้อมูลจริง SETSMART · ใช้ภายในทีม' : tr ? 'Trinity API' : m.mode === 'mock' ? 'ทดสอบสัญญาจำลอง' : 'ข้อมูลจำลองสำหรับเดโม';
  return `<div class="card dsrc">
    <div class="dtop"><b>แหล่งข้อมูลราคา</b><span class="chip ${local || tr ? 'c-good' : 'sim'}">${badge}</span></div>
    <p class="small" style="margin:6px 0 0">${esc(m.note || 'ใช้ข้อมูลจำลองสำหรับเดโม')}</p>
    ${m.rejected.length ? `<p class="small" style="margin:8px 0 0;color:var(--crit)">ไม่ใช้ ${m.rejected.length} รายการที่ไม่ผ่านการตรวจ (ใช้ข้อมูลจำลองแทน): ${m.rejected.map(([k, w]) => `${esc(k)} (${esc(w)})`).join(', ')}</p>` : ''}
    <p class="small muted" style="margin:8px 0 0">บนเว็บสาธารณะใช้ตัวเลขจำลองเสมอ · ถ้าเปิดบนเครื่องผ่าน localhost และมีไฟล์ SET100 ในโฟลเดอร์ local-data/ แอปจะสลับมาใช้ข้อมูลจริง SETSMART สำหรับทดสอบภายในทีม</p>
    <button class="ghostbtn" type="button" data-mrefresh style="margin-top:10px;width:100%">ตรวจข้อมูลใหม่</button></div>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-mrefresh]')){ toast('กำลังตรวจแหล่งข้อมูล…'); refreshMarket().then(() => toast(state.mdata.note || 'ใช้ข้อมูลจำลองสำหรับเดโม')); } });
resetSwingChecks();
refreshMarket();
