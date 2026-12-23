/* ===== first-run tour + one-time tips on each page =====
   Tour: shown once on the home screen for a new visitor; each step lights up one real part of the app.
   Page tips: 1-3 short steps the first time someone opens a stock card, the buy page, market, funds,
   assets or clips. "ข้าม" on the welcome tour, or "ไม่ต้องแสดงคำแนะนำอีก" on any tip, turns them all off.
   Profile > วิธีใช้แอป turns them back on and replays the tour. Saved in this browser only. */
const TOUR_KEY = 'trinity.tour.v1', TIPS_KEY = 'trinity.tips.v1';
/* 3 steps after the welcome (was 8): pick brands -> the 1-minute card + AI note -> demo money + age band.
   Market, funds, assets, clips and the AI button are explained by each page's own tips the first time it opens. */
const TOUR_STEPS = [
  {k:'tr.welcome', start:true},
  {k:'gz.ob1', html:() => typeof brandChips === 'function' ? brandChips() : ''},
  {k:'gz.ob2', sel:'#stocklist [data-open]', obPick:true},
  {k:'gz.ob3', html:() => typeof ageBtns === 'function' ? ageBtns() : ''}
];
/* page tips: which screen, when, and what to point at. Text: t(k + 't') and t(k + 'd'), read when the tip opens */
const PAGE_TIPS = {
  ipo:{when:() => state.tab === 'summary', steps:[
    {sel:'.ringcard', k:'tr.ipo1'},
    {sel:'.seg', k:'tr.ipo2'},
    {sel:'#aibar', k:'tr.ipo3'},
    {sel:'[data-buycard]', k:'tr.ipo4'}]},
  buy:{steps:[
    {sel:'.gzBaht', k:'tr.buy1'},
    {sel:'.card.whatif', k:'tr.buy2'},
    {sel:'.whybox', k:'tr.buy3'}]},
  market:{steps:[
    {sel:'.mkchips, .seg.fseg', k:'tr.mkt1'}]},
  funds:{steps:[
    {sel:'.fgoals, .cats.kinds', k:'tr.fund1'},
    {sel:'.fdrow .fdrisk, .srow.fr .rk', k:'tr.fund2'}]},
  port:{when:() => state.pt === 'all', steps:[
    {sel:'.aschips', k:'tr.port1'},
    {sel:'.astools', k:'tr.port2'}]},
  reels:{steps:[
    {k:'tr.reel1'},
    {sel:'.reel [data-mute]', k:'tr.reel2'}]}
};
const LS_ = {get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} }, del(k){ try { localStorage.removeItem(k); } catch(e){} }};
const TOUR = {steps:null, kind:null, page:null, i:0, el:null, prevFocus:null};
const tourSeen = () => LS_.get(TOUR_KEY) === 'done';
function tipsState(){ try { return JSON.parse(LS_.get(TIPS_KEY) || '{}') || {}; } catch(e){ return {}; } }
function tipsSave(o){ LS_.set(TIPS_KEY, JSON.stringify(o)); }
const tipsOff = () => tipsState().off === true;

function tourClose(how){
  /* the "วิธีใช้" button on home is for first-time visitors only: it goes away with the tour (Profile keeps one) */
  if (TOUR.kind === 'tour'){ const b = document.querySelector('.hhelp'); if (b) b.remove(); LS_.set(TOUR_KEY, 'done'); if (how === 'skip') tipsSave({...tipsState(), off:true}); }
  if (TOUR.kind === 'tip'){ const o = tipsState(); o.seen = {...(o.seen || {}), [TOUR.page]:1}; if (how === 'off') o.off = true; tipsSave(o); }
  if (TOUR.el){ TOUR.el.remove(); TOUR.el = null; }
  ['app', 'aibar'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = false; });
  const tb = document.querySelector('.tabbar'); if (tb) tb.inert = false;
  window.removeEventListener('resize', tourPlace);
  if (TOUR.prevFocus && TOUR.prevFocus.isConnected && TOUR.prevFocus.focus) TOUR.prevFocus.focus();
}
function tourTarget(st){
  if (!st.sel) return null;
  const e = document.querySelector(st.sel); if (!e || e.hidden || (!e.offsetParent && e.id !== 'aibar')) return null;
  return st.box ? (e.closest(st.box) || e) : e;
}
function tourPlace(){
  const root = TOUR.el; if (!root) return;
  const st = TOUR.steps[TOUR.i], scr = root.parentElement.getBoundingClientRect();
  const hole = root.querySelector('.tour-hole'), card = root.querySelector('.tour-card');
  const tg = tourTarget(st);
  if (!tg){ hole.hidden = true; root.classList.add('center'); card.style.top = ''; return; }
  /* bring a target inside the scrolling page into view first */
  const app = document.getElementById('app');
  if (app.contains(tg)){ const r = tg.getBoundingClientRect(), a = app.getBoundingClientRect(); if (r.top < a.top + 60 || r.bottom > a.bottom - 160) app.scrollTop += r.top - a.top - 120; }
  const r = tg.getBoundingClientRect(), pad = 6;
  root.classList.remove('center'); hole.hidden = false;
  const h = Math.min(r.height, scr.height * 0.45);
  Object.assign(hole.style, {left:(r.left - scr.left - pad) + 'px', top:(r.top - scr.top - pad) + 'px', width:(r.width + pad * 2) + 'px', height:(h + pad * 2) + 'px'});
  const ch = card.offsetHeight, below = r.top - scr.top + h + 14, above = r.top - scr.top - 14 - ch;
  card.style.top = (below + ch < scr.height - 8 ? below : above >= 8 ? above : Math.max(8, scr.height - ch - 8)) + 'px';
}
function tourRender(){
  const st = TOUR.steps[TOUR.i], root = TOUR.el, tip = TOUR.kind === 'tip';
  if (st.k){ st.t = t(st.k + 't'); st.d = t(st.k + 'd'); }
  /* step 2: point at the first brand the visitor picked, if it is on the list */
  if (st.obPick){ const b = typeof obGet === 'function' ? obGet().brands[0] : null; st.sel = b && document.querySelector(`#stocklist [data-open="${b}"]`) ? `#stocklist [data-open="${b}"]` : '#stocklist [data-open]'; }
  const first = TOUR.steps[0].start ? 1 : 0, n = TOUR.steps.length - first, k = TOUR.i - first + 1, last = TOUR.i === TOUR.steps.length - 1;
  root.querySelector('.tour-card').innerHTML = `
    ${st.start ? `<img src="${OWL}" alt="" width="64" height="64" class="tour-owl">` : n > 1 ? `<span class="tour-n">${tip ? t('tr.tipN', {k, n}) : k + ' / ' + n}</span>` : `<span class="tour-n">${t('tr.tip')}</span>`}
    <h2 id="tour-t">${esc(st.t)}</h2><p id="tour-d">${esc(st.d)}</p>${st.html ? st.html() : ''}
    <div class="tour-btns">
      <button type="button" class="tour-skip" data-tour-skip>${last && !tip ? t('tr.close') : t('tr.skip')}</button>
      ${TOUR.i > first ? `<button type="button" class="ghostbtn" data-tour-prev>${t('tr.prev')}</button>` : ''}
      <button type="button" class="btn" data-tour-next>${st.start ? t('tr.how') : last ? (tip ? t('tr.got') : t('tr.go')) : t('tr.next')}</button>
    </div>
    ${tip ? `<button type="button" class="tour-off" data-tour-off>${t('tr.off')}</button>` : ''}`;
  tourPlace();
  root.querySelector('[data-tour-next]').focus();
}
function tourOpen(kind, steps, page){
  if (TOUR.el) return;
  const scr = document.querySelector('.screen'); if (!scr) return;
  Object.assign(TOUR, {kind, steps, page, i:0, prevFocus:document.activeElement});
  const root = document.createElement('div');
  root.className = 'tour'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'tour-t'); root.setAttribute('aria-describedby', 'tour-d');
  root.innerHTML = '<div class="tour-hole" hidden></div><div class="tour-card"></div>';
  scr.appendChild(root); TOUR.el = root;
  ['app', 'aibar'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = true; });
  const tb = document.querySelector('.tabbar'); if (tb) tb.inert = true;
  root.addEventListener('click', e => {
    if (e.target.closest('[data-tour-off]')) return tourClose('off');
    if (e.target.closest('[data-tour-skip]')) return tourClose(TOUR.kind === 'tour' && TOUR.i === 0 ? 'skip' : 'done');
    if (e.target.closest('[data-tour-prev]')){ TOUR.i = Math.max(TOUR.steps[0].start ? 1 : 0, TOUR.i - 1); return tourRender(); }
    if (e.target.closest('[data-tour-next]')){ if (TOUR.i === TOUR.steps.length - 1) return tourClose('done'); TOUR.i++; return tourRender(); }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape'){ e.preventDefault(); tourClose('done'); }
    if (e.key === 'Tab'){ const f = [...root.querySelectorAll('button')]; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  });
  window.addEventListener('resize', tourPlace);
  tourRender();
}
function tourStart(){ if (state.screen !== 'home') go({screen:'home'}); tourOpen('tour', TOUR_STEPS); }
const NO_TOUR = /[?&]notour\b/.test(location.search);
/* the welcome tour opens by itself only on home, once, with nothing else on top */
const tourDue = () => !NO_TOUR && !tourSeen() && !TOUR.el && state.screen === 'home' && !document.querySelector('.sheet:not([hidden])');
function tourAuto(){ if (tourDue()) tourStart(); }
/* after each render: show this page's tips once, if the visitor has not turned tips off */
let tipTimer = 0;
function tipsCheck(){
  clearTimeout(tipTimer);
  /* a new visitor who left home before the welcome tour opened gets it when they come back to home */
  if (TOUR.ready && tourDue()){ tipTimer = setTimeout(tourAuto, 400); return; }
  if (NO_TOUR || TOUR.el || !tourSeen() || tipsOff()) return;
  const page = state.screen, cfg = PAGE_TIPS[page]; if (!cfg || (tipsState().seen || {})[page]) return;
  if (cfg.when && !cfg.when()) return;
  tipTimer = setTimeout(() => {
    if (TOUR.el || state.screen !== page || (cfg.when && !cfg.when()) || document.querySelector('.sheet:not([hidden])')) return;
    const steps = cfg.steps.filter(s => !s.sel || tourTarget(s)); if (!steps.length) return;
    tourOpen('tip', steps, page);
  }, 450);
}
if (typeof rerender === 'function'){ const _rr = rerender; rerender = function(){ const r = _rr.apply(this, arguments); tipsCheck(); return r; }; }
/* "วิธีใช้" on home and Profile > วิธีใช้แอป: tips back on, every page fresh, tour from the start */
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')){ e.preventDefault(); LS_.del(TIPS_KEY); tourStart(); } });
/* first visit: wait for the fonts so the highlight lands in the right place, but never longer than TOUR_FONT_WAIT:
   on a slow network the fonts may not arrive at all */
const TOUR_FONT_WAIT = 1500;
if (!tourSeen() && !NO_TOUR){
  const wait = new Promise(ok => setTimeout(ok, TOUR_FONT_WAIT));
  Promise.race([document.fonts && document.fonts.ready ? document.fonts.ready : wait, wait]).then(() => setTimeout(() => { TOUR.ready = true; tourAuto(); }, 400));
}
