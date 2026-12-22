/* ================= market data layer (one switch: demo mock / local SETSMART CSV / Trinity API) =================
   Public demo (github.io): always uses clearly fictional round numbers labeled "ข้อมูลจำลองสำหรับเดโม".
   Local team mode (localhost + local-data/*.csv): reads the organizer's SET100 CSV and computes 1Y swing checks.
   Public real mode (default when data/eod.csv exists): real closing prices saved by tools/snapshot.mjs (Yahoo Finance,
   end of day, fetched the day before a presentation). Same columns as the SETSMART CSV, read by the same parser.
   Future live mode (?api=trinity or live worker): calls AI_ENDPOINT + /market and validates every quote.
   ?api=demo forces the made-up demo numbers. */
const MARKET_TIMEOUT = 5000;
const LOCAL_CSV_PATH = 'local-data/SET100_EOD_2024-12-02_2026-11-30.csv';
const REAL_CSV_PATH = 'data/eod.csv', REAL_META_PATH = 'data/eod-meta.json', REAL_INTRA_PATH = 'data/intraday.json';
/* 5-minute prices of the latest trading day, saved by tools/snapshot.mjs (Yahoo Finance). Returns
   {date, step, s:{TICKER:[[ 'HH:MM', price ], ...]}} with only well-formed series, or null. */
function realIntra(j){
  if (!j || typeof j !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(j.date || '') || !j.s || typeof j.s !== 'object') return null;
  const s = {};
  Object.entries(j.s).forEach(([tk, arr]) => {
    if (!Array.isArray(arr)) return;
    const pts = arr.filter(p => Array.isArray(p) && /^\d\d:\d\d$/.test(p[0]) && typeof p[1] === 'number' && p[1] > 0);
    if (pts.length >= 2) s[tk] = pts;
  });
  return Object.keys(s).length ? {date:j.date, step:+j.step || 5, source:String(j.source || 'Yahoo Finance'), s} : null;
}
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
/* note: an i18n key (dt.*) with noteV as its values, so it follows the language; a plain message is shown as is */
state.mdata = {mode:'demo', status:'ok', note:'dt.noteDemo', rejected:[], at:Date.now()};
/* where the gold price comes from, for the data notes */
const goldNote = () => LIVE.gold && LIVE.gold.sim === false ? t('dt.goldReal', {t:LIVE.gold.t}) : t('dt.goldDemo');
const mdNote = m => (m && m.note) ? (t(m.note, {...m.noteV, g:goldNote()}) || m.note) : t('dt.bDemo');
/* an Error whose message is an i18n key */
const keyErr = (k, v) => Object.assign(new Error(k), {v});

function isLocalHost(){ return ['localhost', '127.0.0.1'].includes(location.hostname); }
function isMockData(){ return !state.mdata || state.mdata.mode === 'demo' || state.mdata.mode === 'mock' || state.mdata.mode === 'snapshot'; }
function isStockMock(sym){
  if (isMockData()) return true;
  if (state.mdata.mode === 'local' || state.mdata.mode === 'real') return !(LIVE.th[sym] && LIVE.th[sym].sim === false);
  return false;
}
function priceNote(sym){
  if (sym ? isStockMock(sym) : isMockData()) return t('demo.price');
  return state.mdata.mode === 'local' ? t('dt.pnLocal', {asof:LIVE.asof}) : state.mdata.mode === 'real' ? t('dt.pnReal', {asof:LIVE.asof}) : t('dt.pnApi', {asof:LIVE.asof});
}
/* stock card header: the green bar above already shows the date of the real close, so only the source is repeated here */
function priceNoteShort(sym){
  return !isStockMock(sym) && state.mdata.mode === 'real' ? t('dt.pnSrc') : priceNote(sym);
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
  const tr = state.mdata && state.mdata.mode === 'trinity', real = state.mdata && state.mdata.mode === 'real';
  el.textContent = local ? t('dt.barLocal') : real ? t('dt.barReal', {asof:LIVE.asof}) : tr ? t('dt.barApi') : t('demo.bar');
  el.classList.toggle('is-local', !!(local || real));
}

/* the checks: a quote is used only if it is a known ticker, a positive finite price and a move inside SET's ±30% limit */
function checkContract(d){
  const bad = [], good = {};
  if (!d || d.v !== 1 || typeof d.quotes !== 'object') return {ok:false, why:'dt.w.format'};
  const ts = Date.parse(d.asof);
  if (!Number.isFinite(ts)) return {ok:false, why:'dt.w.noAsof'};
  if (ts > Date.now() + 864e5) return {ok:false, why:'dt.w.future'};
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  Object.entries(d.quotes).forEach(([tk, q]) => {
    const why = !LIVE.th[tk] ? 'dt.w.unknown' : !q || !fin(q.last) || q.last <= 0 ? 'dt.w.notPos'
      : !fin(q.changePct) || Math.abs(q.changePct) > 30 ? 'dt.w.limit' : '';
    if (why) bad.push([tk, why]); else good[tk] = q;
  });
  const n = Object.keys(good).length;
  if (!n || bad.length > n) return {ok:false, why:'dt.w.half', bad};
  let gold = null;
  if (d.gold){ const g = d.gold; if (fin(g.buy) && fin(g.sell) && g.buy > 0 && g.sell >= g.buy) gold = g; else bad.push(['dt.gold', 'dt.w.gold']); }
  return {ok:true, quotes:good, gold, bad, asof:ts};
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
  state.mdata = {mode:source, status:'ok', note: source === 'trinity' ? 'dt.noteApi' : 'dt.noteMock', noteV:{n:Object.keys(r.quotes).length}, rejected:r.bad, at:Date.now()};
  updateDemoBar();
}
function restoreSnapshot(note, mode, noteV){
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
  delete LIVE.hist; delete LIVE.intra; delete LIVE.histAsof;
  resetSwingChecks();
  syncDemoSimPrices();
  state.mdata = {mode:mode || 'demo', status:note ? 'fallback' : 'ok', note:note || 'dt.noteDemo', noteV, rejected:state.mdata.rejected || [], at:Date.now()};
  updateDemoBar();
}
function mockContract(broken){
  const quotes = {};
  Object.entries(SNAPSHOT.th).forEach(([tk, q]) => { quotes[tk] = {last:q.l, change:q.c, changePct:q.p, value:q.v, pe:q.pe, dy:q.dy}; });
  if (broken){ quotes.CBG.last = -5; quotes.OSP.changePct = 48; quotes.XYZ = {last:10, changePct:1}; }
  return {v:1, source:'mock', asof:'2026-11-30T16:14:00+07:00', quotes, gold:{buy:SNAPSHOT.gold.barBuy, sell:SNAPSHOT.gold.barSell, asof:'2026-11-30T16:02:00+07:00', no:SNAPSHOT.gold.no}};
}

/* parse organizer's SET100 EOD CSV (filtered by totalVolume > 0, latest date + 1Y swing check) */
function applyLocalCsv(text, mode = 'local'){
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error('ไฟล์ CSV ว่าง');
  const head = lines[0].split(',').map(s => s.trim()), col = k => head.indexOf(k);
  const iDate = col('date'), iSym = col('symbol'), iPrior = col('prior'), iOpen = col('open'), iHi = col('high'), iLo = col('low'),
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
      d, prior:parseFloat(c[iPrior]), op:iOpen >= 0 ? parseFloat(c[iOpen]) : NaN, hi:parseFloat(c[iHi]), lo:parseFloat(c[iLo]),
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
    if (SNAPSHOT.th[tk].k) LIVE.th[tk].k = SNAPSHOT.th[tk].k;
    updated++;
  });

  /* build gain / lose / val movers from latest trading date across all SET100 symbols (not DR, ETF or REIT rows) */
  const dayRows = [];
  Object.entries(bySym).forEach(([sym, arr]) => {
    if (SNAPSHOT.th[sym] && SNAPSHOT.th[sym].k) return;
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
    const src = mode === 'real' ? `ราคาสูงสุด-ต่ำสุดคำนวณจากราคาปิดรายวันจริง (Yahoo Finance) 1 ปีล่าสุดถึง ${asof}` : `ราคาสูงสุด-ต่ำสุดคำนวณจากข้อมูล SETSMART รายวันในเครื่อง (1 ปีล่าสุดถึง ${asof})`;
    if (drop >= 40){
      s.checks.swing = 'crit';
      s.signals.unshift({key:'swing', level:'crit', title:'ราคาเหวี่ยงแรงในรอบ 1 ปี', text:`ช่วง 1 ปีถึง ${asof} ราคาสูงสุด ${nf(hi)} บาท ต่ำสุด ${nf(lo)} บาท จุดต่ำสุดห่างจากจุดสูงสุดราว ${Math.round(drop)}% หุ้นตัวนี้เหวี่ยงแรงเป็นปกติ ไม่ได้แปลว่ากำลังจะขึ้นหรือลง แต่ถ้าซื้อตอนราคาสูง อาจติดลบมากได้ในเวลาไม่นาน เหมาะกับเงินที่ไม่ต้องใช้ในเร็ว ๆ นี้`, src});
    } else if (drop >= 30){
      s.checks.swing = 'warn';
      s.signals.unshift({key:'swing', level:'warn', title:'ราคาแกว่งกว้างในรอบ 1 ปี', text:`ช่วง 1 ปีถึง ${asof} ราคาสูงสุด ${nf(hi)} บาท ต่ำสุด ${nf(lo)} บาท จุดต่ำสุดห่างจากจุดสูงสุดราว ${Math.round(drop)}% เป็นการแกว่งปกติของหุ้นตัวนี้ ไม่ได้บอกทิศทางต่อจากนี้`, src});
    } else {
      s.checks.swing = 'ok';
    }
  });

  /* daily prices for the price chart (29-pricechart.js: v = close; o/h/l for candles) and for orders at a set price
     (js/44-orders.js), stock cards only. A missing open, high or low falls back to the close. */
  LIVE.hist = {};
  const okOr = (x, c) => x > 0 ? x : c;
  Object.values(IPOS).forEach(s => { const arr = bySym[s.ticker]; if (arr && arr.length) LIVE.hist[s.ticker] = arr.filter(x => x.close > 0).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)
    .map(x => { const o = okOr(x.op, x.close), h = Math.max(okOr(x.hi, x.close), o, x.close), l = Math.min(okOr(x.lo, x.close), o, x.close); return {d:x.d, v:x.close, o, h, l}; }); });
  LIVE.histAsof = latestDate;
  if (typeof ordSettleNow === 'function') ordSettleNow();
  LIVE.asof = asof;
  syncDemoSimPrices();
  state.mdata = {mode, status:'ok', note:mode === 'real' ? 'dt.noteReal' : 'dt.noteLocal', noteV:{n:updated, asof}, rejected:[], at:Date.now()};
  updateDemoBar();
}

/* indexes and US prices saved next to data/eod.csv. Each value is checked; a bad one keeps its demo number (and label). */
/* gold price announced by the Gold Traders Association, saved by tools/snapshot.mjs; null if missing or not sane */
function realGold(g){
  const ok = x => typeof x === 'number' && Number.isFinite(x) && x > 10000 && x < 200000;
  if (!g || ![g.barBuy, g.barSell, g.ornTax, g.ornSell].every(ok) || g.barSell < g.barBuy || !/^\d{4}-\d{2}-\d{2}$/.test(g.date || '')) return null;
  const fin = x => typeof x === 'number' && Number.isFinite(x) ? x : 0;
  return {barBuy:g.barBuy, barSell:g.barSell, ornTax:g.ornTax, ornSell:g.ornSell, barChgDay:fin(g.barChgDay), barChgLast:fin(g.barChgLast),
    no:g.no || 1, date:g.date, t:thaiShortDate(g.date) + (/^\d\d:\d\d$/.test(g.time || '') ? ' ' + g.time : ''), sim:false};
}
function applyRealMeta(m){
  if (!m || m.v !== 1) return 0;
  const fin = x => typeof x === 'number' && Number.isFinite(x);
  let n = 0;
  Object.entries(m.idx || {}).forEach(([k, x]) => {
    if (!LIVE.idx[k] || !fin(x.l) || x.l <= 0 || !fin(x.p) || Math.abs(x.p) > 30) return;
    LIVE.idx[k] = {l:x.l, c:fin(x.c) ? x.c : 0, p:x.p, h:fin(x.h) ? x.h : x.l, lo:fin(x.lo) ? x.lo : x.l, v:null, sim:false, date:x.date}; n++;
  });
  const usSet = (to, from) => Object.entries(from || {}).forEach(([k, x]) => {
    if (!to[k] || !fin(x.p) || !fin(x.prev) || x.p <= 0 || x.prev <= 0) return;
    Object.assign(to[k], {p:x.p, prev:x.prev, c:x.p - x.prev, pc:(x.p / x.prev - 1) * 100, sim:false}); n++;
  });
  usSet(LIVE.us, m.us); usSet(LIVE.usIdx, m.usIdx);
  if (m.usAsof) LIVE.usAsof = thaiShortDate(m.usAsof);
  const g = realGold(m.gold);
  if (g){ Object.assign(LIVE.gold, g); n++; }
  /* P/E = real close / earnings per share of the last 4 quarters (tools/snapshot.mjs, Yahoo key statistics).
     A loss (EPS 0 or less) has no P/E. Only stocks with a real close; DR, ETF and REIT rows have no EPS. */
  Object.entries(m.eps || {}).forEach(([k, x]) => {
    const q = LIVE.th[k];
    if (!q || q.sim !== false || q.k || !x || !fin(x.eps) || !/^\d{4}-\d\d-\d\d$/.test(x.to || '')) return;
    q.eps = x.eps; q.epsTo = x.to; q.pe = x.eps > 0 && q.l > 0 ? +(q.l / x.eps).toFixed(2) : null; n++;
  });
  return n;
}
async function loadReal(){
  const [c, m] = await Promise.all([fetch(REAL_CSV_PATH, {cache:'no-store'}), fetch(REAL_META_PATH, {cache:'no-store'})]);
  if (!c.ok) throw new Error('no real snapshot');
  applyLocalCsv(await c.text(), 'real');
  if (m.ok){ try { applyRealMeta(await m.json()); } catch(e){ /* indexes and US stay demo, still labeled */ } }
  /* intraday is extra: shown only when it is for the same day as the closing prices */
  try { const r = await fetch(REAL_INTRA_PATH, {cache:'no-store'}); const x = r.ok ? realIntra(await r.json()) : null; LIVE.intra = x && x.date === LIVE.histAsof ? x : null; }
  catch(e){ LIVE.intra = null; }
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
      if (typeof AI_ENDPOINT === 'undefined' || !AI_ENDPOINT) throw keyErr('dt.e.noWorker');
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), MARKET_TIMEOUT);
      const res = await fetch(AI_ENDPOINT.replace(/\/+$/, '') + '/market', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({tickers:Object.keys(LIVE.th), gold:true}), signal:ctl.signal}).finally(() => clearTimeout(tm));
      if (res.status === 501 || res.status === 400) throw keyErr('dt.e.noApi');
      if (!res.ok) throw keyErr('dt.e.status', {s:res.status});
      const d = await res.json(), r = checkContract(d);
      if (!r.ok){ state.mdata.rejected = r.bad || []; throw new Error(r.why); }
      applyContract(r, 'trinity');
    } else if (mode !== 'demo'){
      /* on the team's own computer the organizer's SETSMART file wins; everywhere else the saved real snapshot */
      let done = false;
      if (isLocalHost() && mode !== 'real'){
        try { const res = await fetch(LOCAL_CSV_PATH, {cache:'no-store'}); if (res.ok){ applyLocalCsv(await res.text()); done = true; } } catch(e){ /* no local file: use the snapshot */ }
      }
      if (!done) await loadReal();
    } else {
      restoreSnapshot('', 'demo');
    }
  } catch(e){
    const msg = e.name === 'AbortError' ? 'dt.e.slow' : (mode === 'trinity' || mode === 'mock-bad') ? (e instanceof TypeError ? 'dt.e.conn' : e.message) : '';
    restoreSnapshot(msg, 'demo', e.v);
  }
  if (!['buy', 'fundbuy', 'goldbuy', 'quiz'].includes(state.screen)) rerender(true);
}
/* one line every price label can use */
function srcLine(){
  const m = state.mdata;
  if (m.mode === 'local') return t('dt.slLocal', {asof:LIVE.asof});
  if (m.mode === 'real') return t('dt.slReal', {asof:LIVE.asof, g:goldNote()});
  if (m.mode === 'trinity') return t('dt.pnApi', {asof:LIVE.asof});
  if (m.mode === 'mock') return t('dt.slMock');
  return t('dt.slDemo');
}
function dataSourceHTML(){
  const m = state.mdata, local = m.mode === 'local', tr = m.mode === 'trinity', real = m.mode === 'real';
  const badge = m.status === 'loading' ? t('dt.bLoading') : local ? t('dt.bLocal') : real ? t('dt.bReal') : tr ? 'Trinity API' : m.mode === 'mock' ? t('dt.bMock') : t('dt.bDemo');
  return `<div class="card dsrc">
    <div class="dtop"><b>${t('dt.title')}</b><span class="chip ${local || tr || real ? 'c-good' : 'sim'}">${badge}</span></div>
    <p class="small" style="margin:6px 0 0">${esc(mdNote(m))}</p>
    ${m.rejected.length ? `<p class="small" style="margin:8px 0 0;color:var(--crit)">${t('dt.rejected', {n:m.rejected.length})} ${m.rejected.map(([k, w]) => `${esc(t(k) || k)} (${esc(t(w) || w)})`).join(', ')}</p>` : ''}
    <p class="small muted" style="margin:8px 0 0">${t('dt.howto')}</p>
    <button class="ghostbtn" type="button" data-mrefresh style="margin-top:10px;width:100%">${t('dt.refresh')}</button></div>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-mrefresh]')){ toast(t('dt.checking')); refreshMarket().then(() => toast(mdNote(state.mdata))); } });
resetSwingChecks();
refreshMarket();
