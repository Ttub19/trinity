/* ===== first-run tour =====
   Shown once on the home screen for a new visitor. Each step lights up one real part of the app
   and says what it does. "ข้าม" ends it at any step; Esc does too. Reopen from Profile > วิธีใช้แอป.
   Saved in this browser only: trinity.tour.v1 = 'done'. */
const TOUR_KEY = 'trinity.tour.v1';
const TOUR_STEPS = [
  {t:'ยินดีต้อนรับสู่ Trinity 2.0', d:'แอปฝึกอ่านหุ้นจากแบรนด์ที่คุณใช้ทุกวัน ทุกอย่างในนี้ใช้เงินจำลอง ไม่ใช่เงินจริง ดูวิธีใช้สั้น ๆ ไหม', start:true},
  {sel:'#find', box:'.search', t:'ค้นหาจากแบรนด์', d:'พิมพ์ชื่อร้านหรือแอปที่ใช้ เช่น เซเว่น หรือ AIS แล้วจะเจอหุ้นของบริษัทนั้น'},
  {sel:'#stocklist .srow', t:'รายการหุ้น', d:'ป้าย "ควรรู้" บอกว่าเจอเรื่องต้องระวังกี่เรื่องจาก 6 เรื่องที่ตรวจ แตะแถวไหนก็ได้เพื่อเปิดการ์ดหุ้น ดูสรุป งบ ข่าว และถาม AI'},
  {sel:'[data-nav="market"]', t:'ตลาด', d:'ภาพรวมตลาดหุ้นไทย ราคาทอง ตราสารหนี้ และหุ้นต่างประเทศ ราคาเป็นภาพ ณ วันที่ระบุ ไม่ใช่เรียลไทม์'},
  {sel:'[data-nav="funds"]', t:'กองทุน', d:'กองทุนรวมที่เปิดขายอยู่ เหมาะกับคนที่ไม่อยากเลือกหุ้นเอง ซื้อจำลองได้'},
  {sel:'[data-nav="port"]', t:'ทรัพย์สิน', d:'เงินจำลอง หุ้น กองทุน ทองที่ซื้อไว้ และรายการธุรกรรมทั้งหมดอยู่ที่นี่'},
  {sel:'[data-nav="reels"]', t:'คลิปสั้น', d:'สรุปหุ้นและบทวิเคราะห์เป็นคลิปสั้นมีเสียง ฟังจบในราว 1 นาที'},
  {sel:'#aibar', t:'น้องฮูก (AI)', d:'แตะเพื่อถามเรื่องหุ้นและศัพท์การเงิน ลากไปวางตรงไหนก็ได้ ถ้าอยากได้คำแนะนำเฉพาะตัว ในแชทมีปุ่มคุยกับผู้เชี่ยวชาญ (IC)'},
  {sel:'.profbtn', t:'โปรไฟล์และเงินจำลอง', d:'เติมเงินจำลอง ทำด่านมือใหม่ ตั้งค่า และเปิดดูวิธีใช้นี้อีกครั้งได้ที่นี่', last:true}
];
const TOUR = {i:0, el:null, prevFocus:null};
function tourSeen(){ try { return localStorage.getItem(TOUR_KEY) === 'done'; } catch(e){ return true; } }
function tourEnd(){
  try { localStorage.setItem(TOUR_KEY, 'done'); } catch(e){}
  if (TOUR.el){ TOUR.el.remove(); TOUR.el = null; }
  ['app', 'aibar'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = false; });
  const tb = document.querySelector('.tabbar'); if (tb) tb.inert = false;
  window.removeEventListener('resize', tourPlace);
  if (TOUR.prevFocus && TOUR.prevFocus.focus) TOUR.prevFocus.focus();
}
function tourTarget(st){
  if (!st.sel) return null;
  const e = document.querySelector(st.sel); if (!e || e.hidden || !e.offsetParent && e.id !== 'aibar') return null;
  return st.box ? (e.closest(st.box) || e) : e;
}
function tourPlace(){
  const root = TOUR.el; if (!root) return;
  const st = TOUR_STEPS[TOUR.i], scr = root.parentElement.getBoundingClientRect();
  const hole = root.querySelector('.tour-hole'), card = root.querySelector('.tour-card');
  const tg = tourTarget(st);
  if (!tg){ hole.hidden = true; root.classList.add('center'); card.style.top = ''; return; }
  /* bring a target inside the scrolling page into view first */
  const app = document.getElementById('app');
  if (app.contains(tg)){ const r = tg.getBoundingClientRect(), a = app.getBoundingClientRect(); if (r.top < a.top + 60 || r.bottom > a.bottom - 140) app.scrollTop += r.top - a.top - 120; }
  const r = tg.getBoundingClientRect(), pad = 6;
  root.classList.remove('center'); hole.hidden = false;
  Object.assign(hole.style, {left:(r.left - scr.left - pad) + 'px', top:(r.top - scr.top - pad) + 'px', width:(r.width + pad * 2) + 'px', height:(r.height + pad * 2) + 'px'});
  const ch = card.offsetHeight, below = r.bottom - scr.top + 14, above = r.top - scr.top - 14 - ch;
  card.style.top = (below + ch < scr.height - 8 ? below : Math.max(8, above)) + 'px';
}
function tourRender(){
  const st = TOUR_STEPS[TOUR.i], n = TOUR_STEPS.length - 1, root = TOUR.el;
  root.querySelector('.tour-card').innerHTML = `
    ${st.start ? `<img src="${OWL}" alt="" width="64" height="64" class="tour-owl">` : `<span class="tour-n">${TOUR.i} / ${n}</span>`}
    <h2 id="tour-t">${st.t}</h2><p id="tour-d">${st.d}</p>
    <div class="tour-btns">
      <button type="button" class="tour-skip" data-tour-skip>${st.last ? 'ปิด' : 'ข้าม'}</button>
      ${TOUR.i > 1 ? '<button type="button" class="ghostbtn" data-tour-prev>ย้อน</button>' : ''}
      <button type="button" class="btn" data-tour-next>${st.start ? 'ดูวิธีใช้' : st.last ? 'เริ่มใช้งาน' : 'ถัดไป'}</button>
    </div>`;
  tourPlace();
  root.querySelector('[data-tour-next]').focus();
}
function tourStart(){
  if (TOUR.el) return;
  if (state.screen !== 'home') go({screen:'home'});
  const scr = document.querySelector('.screen'); if (!scr) return;
  TOUR.i = 0; TOUR.prevFocus = document.activeElement;
  const root = document.createElement('div');
  root.className = 'tour'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'tour-t'); root.setAttribute('aria-describedby', 'tour-d');
  root.innerHTML = '<div class="tour-hole" hidden></div><div class="tour-card"></div>';
  scr.appendChild(root); TOUR.el = root;
  ['app', 'aibar'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = true; });
  const tb = document.querySelector('.tabbar'); if (tb) tb.inert = true;
  root.addEventListener('click', e => {
    if (e.target.closest('[data-tour-skip]')) return tourEnd();
    if (e.target.closest('[data-tour-prev]')){ TOUR.i = Math.max(1, TOUR.i - 1); return tourRender(); }
    if (e.target.closest('[data-tour-next]')){ if (TOUR_STEPS[TOUR.i].last) return tourEnd(); TOUR.i++; return tourRender(); }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape'){ e.preventDefault(); tourEnd(); }
    if (e.key === 'Tab'){ const f = [...root.querySelectorAll('button')]; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  });
  window.addEventListener('resize', tourPlace);
  tourRender();
}
/* reopen from the profile menu */
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')){ e.preventDefault(); tourStart(); } });
/* first visit: wait for the home screen and fonts so the highlight lands in the right place */
if (!tourSeen() && !/[?&]notour\b/.test(location.search)){
  const begin = () => setTimeout(() => { if (!tourSeen() && state.screen === 'home' && !document.querySelector('.sheet:not([hidden])')) tourStart(); }, 400);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(begin); else begin();
}
