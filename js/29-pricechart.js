/* ================= price chart for stocks and funds (judges' comment 2) =================
   SVG, no library: a line, or candles for stocks with real open/high/low/close, plus a "1 day" view of the latest
   trading day every 5 minutes when data/intraday.json has it. Stocks: on the public site a made-up series that ends at the demo price,
   labeled "ข้อมูลจำลอง"; in local team mode the SETSMART closes from local-data/ (LIVE.hist).
   Funds: NAV history from the team Worker (/fund → navSeries, SEC Open Data). */
const PC_DAYS = {'1M':30, '6M':182, '1Y':365};

/* SVG path "M x y L x y ..." for values in a w × h box; '' when fewer than 2 numbers */
function chartPath(values, w, h){
  const v = (values || []).filter(x => typeof x === 'number' && Number.isFinite(x));
  if (v.length < 2) return '';
  let lo = Infinity, hi = -Infinity;
  v.forEach(x => { if (x < lo) lo = x; if (x > hi) hi = x; });
  const span = hi - lo, step = w / (v.length - 1);
  return v.map((x, i) => (i ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + (span ? h - (x - lo) / span * h : h / 2).toFixed(1)).join(' ');
}
/* average of the last n closes, one point per day from the nth day on (the "50-day average" of technical charts) */
const MA_DAYS = 50;
function movingAvg(series, n){
  const v = (series || []).filter(x => x && typeof x.v === 'number' && Number.isFinite(x.v)), out = [];
  let sum = 0;
  v.forEach((x, i) => { sum += x.v; if (i >= n) sum -= v[i - n].v; if (i >= n - 1) out.push({d:x.d, v:sum / n}); });
  return out;
}
/* like chartPath, but on a scale given from outside so the price and its average line up; a null leaves a gap */
function scaledPath(values, w, h, lo, hi){
  const span = hi - lo, step = values.length > 1 ? w / (values.length - 1) : 0, out = [];
  let pen = 'M';
  values.forEach((x, i) => {
    if (typeof x !== 'number' || !Number.isFinite(x)){ pen = 'M'; return; }
    out.push(pen + (i * step).toFixed(1) + ' ' + (span ? h - (x - lo) / span * h : h / 2).toFixed(1));
    pen = 'L';
  });
  return out.join(' ');
}
/* last 1 month / 6 months / 1 year, counted in calendar days back from the newest point */
function sliceRange(series, range){
  if (!series || !series.length) return [];
  const days = PC_DAYS[range] || 365, last = Date.parse(series[series.length - 1].d);
  const cut = last - days * 864e5;
  return series.filter(x => Date.parse(x.d) > cut);
}
/* made-up daily closes for the demo: same every visit, weekdays only, ends exactly at `last` */
function mockSeries(sym, last){
  if (!(last > 0)) return [];
  let seed = 0; for (const ch of String(sym)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const end = Date.UTC(2026, 10, 30), out = [];
  let v = last;
  for (let i = 0; i <= 365; i++){
    const dt = new Date(end - i * 864e5), wd = dt.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    out.push({d:dt.toISOString().slice(0, 10), v:Math.round(v * 100) / 100});
    v = Math.max(last * 0.2, v / (1 + (rnd() - 0.5) * 0.025));
  }
  return out.reverse();
}
function stockSeries(sym){
  const mock = typeof isStockMock === 'function' ? isStockMock(sym) : true;
  if (!mock) return {series:(typeof LIVE !== 'undefined' && LIVE.hist && LIVE.hist[sym]) || [], mock:false, src:t(state.mdata && state.mdata.mode === 'real' ? 'pc.srcReal' : 'pc.srcSet')};
  const q = typeof LIVE !== 'undefined' && LIVE.th && LIVE.th[sym];
  return {series:q ? mockSeries(sym, q.l) : [], mock:true, src:t('pc.srcMock')};
}
function fundState(id){
  const has = typeof SEC_PROJ !== 'undefined' && SEC_PROJ[id];
  const d = typeof SECF !== 'undefined' ? SECF[id] : null;
  if (!d && !has) return {series:[]};
  if (!d || d.loading) return {loading:true};
  if (d.error) return {error:true};
  if (d.navPending && !(d.navSeries && d.navSeries.length)) return {pending:true};
  return {series:(d.navSeries || []).filter(x => x && x[1] > 0).map(([dd, v]) => ({d:dd, v})), src:t('pc.srcSec')};
}
const pcMoney = n => Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:n < 100 ? 4 : 2});
/* candles for bars {o,h,l,v} (v = close) in a w × h box: a wick from high to low and a body from open to close.
   Up days (close >= open) get class cu, down days cd. '' when fewer than 2 good bars. */
function candleSVG(bars, w, h){
  const b = (bars || []).filter(x => x && [x.o, x.h, x.l, x.v].every(n => typeof n === 'number' && n > 0));
  if (b.length < 2) return '';
  let lo = Infinity, hi = -Infinity;
  b.forEach(x => { if (x.l < lo) lo = x.l; if (x.h > hi) hi = x.h; });
  const span = hi - lo || 1, slot = w / b.length, bw = Math.max(1, Math.min(8, slot * 0.6)), y = v => h - (v - lo) / span * h;
  return b.map((x, i) => {
    const cx = ((i + 0.5) * slot).toFixed(1), y1 = y(Math.max(x.o, x.v)), y2 = y(Math.min(x.o, x.v));
    return `<g class="${x.v >= x.o ? 'cu' : 'cd'}"><line x1="${cx}" x2="${cx}" y1="${y(x.h).toFixed(1)}" y2="${y(x.l).toFixed(1)}"/><rect x="${(+cx - bw / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, y2 - y1).toFixed(1)}"/></g>`;
  }).join('');
}
/* daily bars to weekly bars (Monday to Friday), so a 1-year candle chart stays readable; d is the week's first day */
function weekBars(bars){
  const out = [];
  (bars || []).forEach(x => {
    const ms = Date.parse(x.d), wk = new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10), last = out[out.length - 1];
    if (last && last.wk === wk){ last.h = Math.max(last.h, x.h); last.l = Math.min(last.l, x.l); last.v = x.v; last.d2 = x.d; }
    else out.push({wk, d:x.d, d2:x.d, o:x.o, h:x.h, l:x.l, v:x.v});
  });
  return out;
}
/* intraday: x by clock time (the lunch break is a straight stretch), y by price; ref (yesterday's close) widens the range.
   Returns {d, ry} (ry = y of ref, or null) or null when fewer than 2 points. */
const pcMin = s => +String(s).slice(0, 2) * 60 + +String(s).slice(3, 5);
function intraPath(pts, w, h, ref){
  const p = (pts || []).filter(x => Array.isArray(x) && x[1] > 0);
  if (p.length < 2) return null;
  /* at least 2% of the price from bottom to top, so a move of one price step does not fill the whole height */
  const vals = p.map(x => x[1]).concat(ref > 0 ? [ref] : []), mid = (Math.min(...vals) + Math.max(...vals)) / 2;
  const lo = Math.min(Math.min(...vals), mid * 0.99), hi = Math.max(Math.max(...vals), mid * 1.01), span = hi - lo;
  const t0 = pcMin(p[0][0]), tn = pcMin(p[p.length - 1][0]) - t0 || 1, y = v => span ? h - (v - lo) / span * h : h / 2;
  return {d:p.map((x, i) => (i ? 'L' : 'M') + ((pcMin(x[0]) - t0) / tn * w).toFixed(1) + ' ' + y(x[1]).toFixed(1)).join(' '), ry:ref > 0 ? y(ref) : null};
}
const pcFmtD = s => (typeof secfDate === 'function' && !(typeof LANG !== 'undefined' && LANG === 'en')) ? secfDate(s) : s;
const pcChg = (a, b) => { const c = (b / a - 1) * 100, cls = c > 0 ? 'up' : c < 0 ? 'dn' : ''; return {c, cls, txt:`<span class="pcchg ${cls}">${c > 0 ? '+' : ''}${c.toFixed(2)}%</span>`}; };
function pcBody(kind, id){
  const st = kind === 'fund' ? fundState(id) : stockSeries(id);
  const intra = kind === 'stock' && !st.mock && typeof LIVE !== 'undefined' && LIVE.intra && LIVE.intra.s && LIVE.intra.s[id] ? LIVE.intra : null;
  const want = typeof state === 'object' && state ? state.pcRange : '';
  const range = want === '1D' && intra ? '1D' : PC_DAYS[want] ? want : '6M';
  const canCandle = kind === 'stock' && !st.mock && (st.series || []).some(x => x.o > 0 && x.h > 0 && x.l > 0);
  const mode = canCandle && range !== '1D' && state.pcMode === 'candle' ? 'candle' : 'line';
  const head = `<div class="pch"><b>${kind === 'fund' ? t('pc.titleFund') : t('pc.title')}</b>`;
  const ranges = (intra ? [['1D', t('pc.1D')]] : []).concat([['1M', t('pc.1M')], ['6M', t('pc.6M')], ['1Y', t('pc.1Y')]]);
  const tabs = `<div class="pcTabs" role="group" aria-label="${t('pc.range')}">${ranges.map(([k, l]) => `<button type="button" data-pcr="${k}" aria-pressed="${k === range}">${l}</button>`).join('')}</div>`
    + (canCandle && range !== '1D' ? `<div class="pcMode" role="group" aria-label="${t('pc.modeAria')}">${[['line', t('pc.line')], ['candle', t('pc.candle')]].map(([k, l]) => `<button type="button" data-pcm="${k}" aria-pressed="${k === mode}">${l}</button>`).join('')}</div>` : '');
  if (st.loading) return head + '</div>' + tabs + `<p class="pcmsg">${t('pc.loading')}</p>`;
  if (st.pending) return head + '</div>' + tabs + `<p class="pcmsg">${t('pc.pending')}</p>`;
  if (st.error) return head + '</div>' + tabs + `<p class="pcmsg">${t('pc.error')}</p><button type="button" class="ghostbtn" data-pcretry>${t('pc.retry')}</button>`;
  const chip = st.mock ? `<span class="chip sim">${t('pc.mock')}</span>` : '';
  if (range === '1D'){
    /* the latest trading day, every 5 minutes, against the close of the trading day before it */
    const pts = intra.s[id], prevBar = (st.series || []).filter(x => x.d < intra.date).pop(), ref = prevBar ? prevBar.v : 0;
    const ip = intraPath(pts, 312, 112, ref), last = pts[pts.length - 1][1], vals = pts.map(x => x[1]);
    if (!ip) return head + chip + '</div>' + tabs + `<p class="pcmsg">${t('pc.notEnough')}</p>`;
    const ch = pcChg(ref > 0 ? ref : pts[0][1], last);
    return head + chip + '</div>' + tabs +
      `<svg class="pchart ${ch.cls}" viewBox="0 0 320 120" width="100%" role="img" aria-label="${t('pc.aria')} ${t('pc.1D')}: ${pcMoney(pts[0][1])} → ${pcMoney(last)}"><g transform="translate(4 4)">${ip.ry != null ? `<line class="pcref" x1="0" x2="312" y1="${ip.ry.toFixed(1)}" y2="${ip.ry.toFixed(1)}"/>` : ''}<path d="${ip.d}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></g></svg>
      <div class="pcax num"><span>${esc(pts[0][0])}</span>${ch.txt}<span>${esc(pts[pts.length - 1][0])}</span></div>
      <p class="pcmsg num">${t('pc.lohi')} ${pcMoney(Math.min(...vals))} · ${t('pc.hi')} ${pcMoney(Math.max(...vals))}${ref > 0 ? ' · ' + t('pc.prevClose', {p:pcMoney(ref)}) : ''}</p>
      <p class="pcmsg">${t('pc.intraNote', {d:esc(pcFmtD(intra.date)), m:intra.step})}</p>
      <p class="pcmsg">${t('pc.src')}: ${t('pc.srcIntra')}</p>`;
  }
  const pts = sliceRange(st.series, range);
  if (pts.length < 2) return head + chip + '</div>' + tabs + `<p class="pcmsg">${t('pc.notEnough')}</p>`;
  const first = pts[0].v, last = pts[pts.length - 1].v, ch = pcChg(first, last);
  const weekly = mode === 'candle' && pts.length > 130, bars = weekly ? weekBars(pts) : pts;
  const lo = mode === 'candle' ? Math.min(...bars.map(x => x.l)) : Math.min(...pts.map(x => x.v));
  const hi = mode === 'candle' ? Math.max(...bars.map(x => x.h)) : Math.max(...pts.map(x => x.v));
  const aria = `${t('pc.aria')} ${range}: ${pcMoney(first)} → ${pcMoney(last)}`;
  /* line mode: the 50-day average, worked out on the whole series so it starts at the left edge when there is enough history */
  const maBy = new Map(mode === 'line' ? movingAvg(st.series, MA_DAYS).map(x => [x.d, x.v]) : []);
  const maVals = pts.map(x => maBy.has(x.d) ? maBy.get(x.d) : null), maLast = maVals[maVals.length - 1];
  const hasMa = maVals.filter(v => v != null).length >= 2 && maLast != null;
  const sLo = hasMa ? Math.min(lo, ...maVals.filter(v => v != null)) : lo, sHi = hasMa ? Math.max(hi, ...maVals.filter(v => v != null)) : hi;
  const svg = mode === 'candle'
    ? `<svg class="pchart pcc" viewBox="0 0 320 120" width="100%" role="img" aria-label="${aria} (${t('pc.candle')})"><g transform="translate(4 4)">${candleSVG(bars, 312, 112)}</g></svg>`
    : `<svg class="pchart ${ch.cls}" viewBox="0 0 320 120" width="100%" role="img" aria-label="${aria}${hasMa ? ', ' + t('pc.ma') + ' ' + pcMoney(maLast) : ''}"><g transform="translate(4 4)">${hasMa ? `<path class="pcma" d="${scaledPath(maVals, 312, 112, sLo, sHi)}" fill="none" stroke-width="1.6" stroke-dasharray="4 3"/>` : ''}<path d="${hasMa ? scaledPath(pts.map(x => x.v), 312, 112, sLo, sHi) : chartPath(pts.map(x => x.v), 312, 112)}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></g></svg>`;
  const maLine = hasMa ? `<p class="pcmsg pcleg"><i class="lgp ${ch.cls}" aria-hidden="true"></i>${t('pc.price')} <i class="lgm" aria-hidden="true"></i>${t('pc.ma')} · ${t(last >= maLast ? 'pc.maAbove' : 'pc.maBelow')}</p><p class="pcmsg">${t('pc.maNote')}</p>` : '';
  return head + chip + '</div>' + tabs + svg +
    `<div class="pcax num"><span>${esc(pcFmtD(pts[0].d))}</span>${ch.txt}<span>${esc(pcFmtD(pts[pts.length - 1].d))}</span></div>
    <p class="pcmsg num">${t('pc.lohi')} ${pcMoney(lo)} · ${t('pc.hi')} ${pcMoney(hi)} · ${t('pc.past')}</p>
    ${maLine}
    ${mode === 'candle' ? `<p class="pcmsg">${t(weekly ? 'pc.candleWeek' : 'pc.candleDay')}</p>` : ''}
    <p class="pcmsg">${t('pc.src')}: ${esc(st.src || '')}</p>`;
}
function priceChartCard(kind, id){
  return `<div class="card pcard" data-pchart="${kind}" data-pcid="${esc(id)}" aria-live="polite">${pcBody(kind, id)}</div>`;
}
function pcRefresh(){
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  document.querySelectorAll('[data-pchart]').forEach(el => { el.innerHTML = pcBody(el.dataset.pchart, el.dataset.pcid); });
}
document.addEventListener('click', e => {
  const r = e.target.closest && e.target.closest('[data-pcr]');
  if (r){ state.pcRange = r.dataset.pcr; pcRefresh(); return; }
  const m = e.target.closest && e.target.closest('[data-pcm]');
  if (m){ state.pcMode = m.dataset.pcm; pcRefresh(); return; }
  const rt = e.target.closest && e.target.closest('[data-pcretry]');
  if (rt){
    const id = rt.closest('[data-pchart]').dataset.pcid;
    if (typeof SECF !== 'undefined') delete SECF[id];
    if (typeof secFundLoad === 'function'){ secFundLoad(id); pcRefresh(); }
  }
});
/* redraw fund charts when 27-secfund.js finishes loading */
if (typeof secFundLoad === 'function'){ const _sfl = secFundLoad; secFundLoad = async function(id){ const p = _sfl.apply(this, arguments); pcRefresh(); await p; pcRefresh(); }; }
