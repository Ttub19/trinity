/* ===== first-run tour + one-time tips on each page =====
   Tour: shown once on the home screen for a new visitor; each step lights up one real part of the app.
   Page tips: 1-3 short steps the first time someone opens a stock card, the buy page, market, funds,
   assets or clips. "ข้าม" on the welcome tour, or "ไม่ต้องแสดงคำแนะนำอีก" on any tip, turns them all off.
   Profile > วิธีใช้แอป turns them back on and replays the tour. Saved in this browser only. */
const TOUR_KEY = 'trinity.tour.v1', TIPS_KEY = 'trinity.tips.v1';
const TOUR_STEPS = [
  {t:'ยินดีต้อนรับสู่ Trinity 2.0', d:'แอปฝึกอ่านหุ้นจากแบรนด์ที่คุณใช้ทุกวัน ทุกอย่างในนี้ใช้เงินจำลอง ไม่ใช่เงินจริง ดูวิธีใช้สั้น ๆ ไหม', start:true},
  {sel:'#find', box:'.search', t:'ค้นหาจากแบรนด์', d:'พิมพ์ชื่อร้านหรือแอปที่ใช้ เช่น เซเว่น หรือ AIS แล้วจะเจอหุ้นของบริษัทนั้น'},
  {sel:'#stocklist .srow', t:'รายการหุ้น', d:'ป้าย "ควรรู้" บอกว่าเจอเรื่องต้องระวังกี่เรื่องจาก 6 เรื่องที่ตรวจ แตะแถวไหนก็ได้เพื่อเปิดการ์ดหุ้น'},
  {sel:'[data-nav="market"]', t:'ตลาด', d:'ภาพรวมตลาดหุ้นไทย ราคาทอง ตราสารหนี้ และหุ้นต่างประเทศ บนเว็บสาธารณะใช้ตัวเลขจำลองสำหรับเดโม ไม่ใช่ราคาตลาดจริง'},
  {sel:'[data-nav="funds"]', t:'กองทุน', d:'กองทุนรวมที่เปิดขายอยู่ เหมาะกับคนที่ไม่อยากเลือกหุ้นเอง ซื้อจำลองได้'},
  {sel:'[data-nav="port"]', t:'ทรัพย์สิน', d:'เงินจำลอง หุ้น กองทุน ทองที่ซื้อไว้ และรายการธุรกรรมทั้งหมดอยู่ที่นี่'},
  {sel:'[data-nav="reels"]', t:'คลิปสั้น', d:'สรุปหุ้นและบทวิเคราะห์เป็นคลิปสั้นมีเสียง ฟังจบในราว 1 นาที'},
  {sel:'#aibar', t:'น้องฮูก (AI)', d:'แตะเพื่อถามเรื่องหุ้นและศัพท์การเงิน ลากไปวางตรงไหนก็ได้ ถ้าอยากได้คำแนะนำเฉพาะตัว ในแชทมีปุ่มคุยกับผู้เชี่ยวชาญ (IC)'},
  {sel:'.profbtn', t:'โปรไฟล์และเงินจำลอง', d:'เติมเงินจำลอง ทำด่านมือใหม่ ตั้งค่า และเปิดดูวิธีใช้นี้อีกครั้งได้ที่นี่'}
];
/* page tips: which screen, when, and what to point at */
const PAGE_TIPS = {
  ipo:{when:() => state.tab === 'summary', steps:[
    {sel:'.ringcard', t:'การ์ดหุ้น: เรื่องที่ต้องระวัง', d:'วงแหวนนับว่าเจอเรื่องต้องระวังกี่เรื่องจาก 6 เรื่องที่ตรวจ รายการข้างใต้บอกผลแต่ละเรื่อง ✓ คือไม่เจอปัญหา ! คือต้องระวัง'},
    {sel:'.seg', t:'สรุป งบ ข่าว ถาม AI', d:'สลับดูงบการเงินย้อนหลัง ข่าวล่าสุด หรือถามน้องฮูกเรื่องหุ้นตัวนี้ หัวข้อในหน้าสรุปแตะเพื่อเปิดอ่านได้'},
    {sel:'[data-buycard]', t:'ซื้อจำลอง', d:'ลองซื้อด้วยเงินจำลอง ไม่ใช่เงินจริง ครั้งแรกต้องผ่านด่านมือใหม่ 3 ข้อก่อน'}]},
  buy:{steps:[
    {sel:'#qty', box:'.qty', t:'ใส่จำนวนหุ้น', d:'พิมพ์เองหรือกดปุ่มลัดด้านล่าง ซื้อตั้งแต่ 1 หุ้นได้ ครบ 100 หุ้นขึ้นไปจะซื้อขายในกระดานปกติ'},
    {sel:'.card.whatif', t:'ถ้าราคาลงล่ะ', d:'ดูว่าเงินที่จะลงจะเหลือเท่าไหร่ถ้าราคาลง 10 20 หรือ 30% ก่อนตัดสินใจ'},
    {sel:'.whybox', t:'เขียนเหตุผลที่ซื้อ', d:'อีก 30 วันแอปจะชวนกลับมาอ่านว่าเหตุผลยังจริงอยู่ไหม ดูย้อนหลังได้ที่ทรัพย์สิน'}]},
  market:{steps:[
    {sel:'.seg.fseg', t:'ตลาด', d:'เลื่อนแถบนี้เพื่อสลับดูหุ้นแนะนำ ตลาดหุ้น ทอง ตราสารหนี้ และหุ้นรายตัว แตะรายการเพื่อดูรายละเอียด'}]},
  funds:{steps:[
    {sel:'.cats.kinds', t:'เลือกประเภทกองทุน', d:'Term Fund ถือจนครบกำหนด กองทั่วไปซื้อขายได้ทุกวันทำการ'},
    {sel:'.srow.fr .rk', t:'ระดับความเสี่ยง', d:'เลข 1 ถึง 8 ยิ่งสูงยิ่งเสี่ยง ราคาขึ้นลงแรงขึ้น แตะกองทุนเพื่อดูว่าลงทุนในอะไร'}]},
  port:{when:() => state.pt === 'all', steps:[
    {sel:'.seg', t:'ทรัพย์สินแยกตามประเภท', d:'ดูภาพรวม หรือแยกเป็นเงินสด หุ้น กองทุน และทอง แต่ละแบบมีหน้าของตัวเอง'},
    {sel:'.acts', t:'ปุ่มลัด', d:'เติมเงินจำลอง ไปซื้อหุ้น กองทุน หรือทอง และดูรายการธุรกรรมทั้งหมด'}]},
  reels:{steps:[
    {t:'คลิปสั้น', d:'ปัดขึ้นเพื่อดูคลิปถัดไป แตะกลางจอเพื่อหยุด คลิปไหนพูดถึงหุ้น จะมีปุ่มเปิดการ์ดอยู่ด้านขวา'},
    {sel:'.reel [data-mute]', t:'เปิดหรือปิดเสียง', d:'น้องฮูกพูดสรุปให้ฟัง แตะตรงนี้ถ้าอยู่ในที่ที่เปิดเสียงไม่ได้'}]}
};
const LS_ = {get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} }, del(k){ try { localStorage.removeItem(k); } catch(e){} }};
const TOUR = {steps:null, kind:null, page:null, i:0, el:null, prevFocus:null};
const tourSeen = () => LS_.get(TOUR_KEY) === 'done';
function tipsState(){ try { return JSON.parse(LS_.get(TIPS_KEY) || '{}') || {}; } catch(e){ return {}; } }
function tipsSave(o){ LS_.set(TIPS_KEY, JSON.stringify(o)); }
const tipsOff = () => tipsState().off === true;

function tourClose(how){
  if (TOUR.kind === 'tour'){ LS_.set(TOUR_KEY, 'done'); if (how === 'skip') tipsSave({...tipsState(), off:true}); }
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
  const first = TOUR.steps[0].start ? 1 : 0, n = TOUR.steps.length - first, k = TOUR.i - first + 1, last = TOUR.i === TOUR.steps.length - 1;
  root.querySelector('.tour-card').innerHTML = `
    ${st.start ? `<img src="${OWL}" alt="" width="64" height="64" class="tour-owl">` : n > 1 ? `<span class="tour-n">${tip ? 'คำแนะนำ ' : ''}${k} / ${n}</span>` : `<span class="tour-n">คำแนะนำ</span>`}
    <h2 id="tour-t">${st.t}</h2><p id="tour-d">${st.d}</p>
    <div class="tour-btns">
      <button type="button" class="tour-skip" data-tour-skip>${last && !tip ? 'ปิด' : 'ข้าม'}</button>
      ${TOUR.i > first ? '<button type="button" class="ghostbtn" data-tour-prev>ย้อน</button>' : ''}
      <button type="button" class="btn" data-tour-next>${st.start ? 'ดูวิธีใช้' : last ? (tip ? 'เข้าใจแล้ว' : 'เริ่มใช้งาน') : 'ถัดไป'}</button>
    </div>
    ${tip ? '<button type="button" class="tour-off" data-tour-off>ไม่ต้องแสดงคำแนะนำอีก</button>' : ''}`;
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
/* after each render: show this page's tips once, if the visitor has not turned tips off */
let tipTimer = 0;
function tipsCheck(){
  clearTimeout(tipTimer);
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
/* Profile > วิธีใช้แอป: tips back on, every page fresh, tour from the start */
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')){ e.preventDefault(); LS_.del(TIPS_KEY); tourStart(); } });
/* first visit: wait for the home screen and fonts so the highlight lands in the right place */
if (!tourSeen() && !NO_TOUR){
  const begin = () => setTimeout(() => { if (!tourSeen() && state.screen === 'home' && !document.querySelector('.sheet:not([hidden])')) tourStart(); }, 400);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(begin); else begin();
}
