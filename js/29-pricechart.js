/* ================= price chart for stocks and funds (judges' comment 2) =================
   One SVG line, no library. Stocks: on the public site a made-up series that ends at the demo price,
   labeled "ข้อมูลจำลอง"; in local team mode the SETSMART closes from local-data/ (LIVE.hist).
   Funds: NAV history from the team Worker (/fund → navSeries, SEC Open Data). */
const PC_DAYS = {'1M':30, '6M':182, '1Y':365};
const pcT = (k, th) => (typeof t === 'function' && t(k)) || th;

/* SVG path "M x y L x y ..." for values in a w × h box; '' when fewer than 2 numbers */
function chartPath(values, w, h){
  const v = (values || []).filter(x => typeof x === 'number' && Number.isFinite(x));
  if (v.length < 2) return '';
  let lo = Infinity, hi = -Infinity;
  v.forEach(x => { if (x < lo) lo = x; if (x > hi) hi = x; });
  const span = hi - lo, step = w / (v.length - 1);
  return v.map((x, i) => (i ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + (span ? h - (x - lo) / span * h : h / 2).toFixed(1)).join(' ');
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
  if (!mock) return {series:(typeof LIVE !== 'undefined' && LIVE.hist && LIVE.hist[sym]) || [], mock:false, src:pcT('pc.srcSet', 'ราคาปิดรายวัน SETSMART ในเครื่อง · ใช้ภายในทีม')};
  const q = typeof LIVE !== 'undefined' && LIVE.th && LIVE.th[sym];
  return {series:q ? mockSeries(sym, q.l) : [], mock:true, src:pcT('pc.srcMock', 'ข้อมูลจำลองสำหรับเดโม ไม่ใช่ราคาตลาดจริง')};
}
function fundState(id){
  const has = typeof SEC_PROJ !== 'undefined' && SEC_PROJ[id];
  const d = typeof SECF !== 'undefined' ? SECF[id] : null;
  if (!d && !has) return {series:[]};
  if (!d || d.loading) return {loading:true};
  if (d.error) return {error:true};
  return {series:(d.navSeries || []).filter(x => x && x[1] > 0).map(([dd, v]) => ({d:dd, v})), src:pcT('pc.srcSec', 'NAV ต่อหน่วยจาก SEC Open Data (ก.ล.ต.)')};
}
const pcMoney = n => Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:n < 100 ? 4 : 2});
function pcBody(kind, id){
  const range = PC_DAYS[(typeof state === 'object' && state && state.pcRange) || ''] ? state.pcRange : '6M';
  const head = `<div class="pch"><b>${kind === 'fund' ? pcT('pc.titleFund', 'กราฟ NAV ย้อนหลัง') : pcT('pc.title', 'กราฟราคาย้อนหลัง')}</b>`;
  const tabs = `<div class="pcTabs" role="group" aria-label="${pcT('pc.range', 'ช่วงเวลา')}">${[['1M', pcT('pc.1M', '1 เดือน')], ['6M', pcT('pc.6M', '6 เดือน')], ['1Y', pcT('pc.1Y', '1 ปี')]].map(([k, l]) => `<button type="button" data-pcr="${k}" aria-pressed="${k === range}">${l}</button>`).join('')}</div>`;
  const st = kind === 'fund' ? fundState(id) : stockSeries(id);
  if (st.loading) return head + '</div>' + tabs + `<p class="pcmsg">${pcT('pc.loading', 'กำลังโหลด NAV จาก ก.ล.ต.…')}</p>`;
  if (st.error) return head + '</div>' + tabs + `<p class="pcmsg">${pcT('pc.error', 'ตอนนี้โหลดข้อมูลไม่ได้')}</p><button type="button" class="ghostbtn" data-pcretry>${pcT('pc.retry', 'ลองใหม่')}</button>`;
  const pts = sliceRange(st.series, range);
  const chip = st.mock ? `<span class="chip sim">${pcT('pc.mock', 'ข้อมูลจำลอง')}</span>` : '';
  if (pts.length < 2) return head + chip + '</div>' + tabs + `<p class="pcmsg">${pcT('pc.notEnough', 'ข้อมูลยังไม่พอสำหรับวาดกราฟช่วงนี้ (เช่น กองเพิ่งเปิด)')}</p>`;
  const first = pts[0].v, last = pts[pts.length - 1].v, chg = (last / first - 1) * 100;
  const cls = chg > 0 ? 'up' : chg < 0 ? 'dn' : '';
  const vals = pts.map(x => x.v), lo = Math.min(...vals), hi = Math.max(...vals);
  const d = chartPath(vals, 312, 112);
  const fmtD = s => (typeof secfDate === 'function' && !(typeof LANG !== 'undefined' && LANG === 'en')) ? secfDate(s) : s;
  return head + chip + '</div>' + tabs +
    `<svg class="pchart ${cls}" viewBox="0 0 320 120" width="100%" role="img" aria-label="${pcT('pc.aria', 'กราฟช่วง')} ${range}: ${pcMoney(first)} → ${pcMoney(last)}"><g transform="translate(4 4)"><path d="${d}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g></svg>
    <div class="pcax num"><span>${esc(fmtD(pts[0].d))}</span><span class="pcchg ${cls}">${chg > 0 ? '+' : ''}${chg.toFixed(2)}%</span><span>${esc(fmtD(pts[pts.length - 1].d))}</span></div>
    <p class="pcmsg num">${pcT('pc.lohi', 'ต่ำสุด')} ${pcMoney(lo)} · ${pcT('pc.hi', 'สูงสุด')} ${pcMoney(hi)} · ${pcT('pc.past', 'ราคาในอดีตไม่ได้บอกราคาในอนาคต')}</p>
    <p class="pcmsg">${pcT('pc.src', 'ที่มา')}: ${esc(st.src || '')}</p>`;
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
  const rt = e.target.closest && e.target.closest('[data-pcretry]');
  if (rt){
    const id = rt.closest('[data-pchart]').dataset.pcid;
    if (typeof SECF !== 'undefined') delete SECF[id];
    if (typeof secFundLoad === 'function'){ secFundLoad(id); pcRefresh(); }
  }
});
/* redraw fund charts when 27-secfund.js finishes loading */
if (typeof secFundLoad === 'function'){ const _sfl = secFundLoad; secFundLoad = async function(id){ const p = _sfl.apply(this, arguments); pcRefresh(); await p; pcRefresh(); }; }
