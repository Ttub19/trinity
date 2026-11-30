const CATS = [['all','ทั้งหมด'],['food','กินดื่ม'],['shop','ช้อป'],['tech','มือถือ เน็ต'],['life','ไลฟ์สไตล์']];
function tileHTML(ipo){
  const n = foundCount(ipo), crit = Object.values(ipo.checks).includes('crit');
  const tone = n === 0 ? 'ok' : crit ? 'crit' : 'warn';
  return `<button class="tile" type="button" data-open="${ipo.id}" data-cat="${ipo.cat}" data-find="${esc((ipo.brand + ' ' + ipo.ticker + ' ' + ipo.name).toLowerCase())}">
    <span class="tile-top">${ring(ipo, 40)}<span class="tick">${ipo.ticker}</span></span>
    <b>${esc(ipo.brand)}</b>
    <span class="tile-what">${esc(ipo.sector)}</span>
    <span class="tile-flag ${tone}"><i></i>${n ? 'ควรรู้ ' + n + ' เรื่อง' : 'ยังไม่เจอเรื่องต้องระวัง'}</span>
  </button>`;
}
function home(){
  const ids = Object.keys(IPOS), pick = ['cpall','advanc','or','cbg'];
  return `
    <header class="bhead"><span class="bbrand"><img src="${MARK}" alt="" width="34" height="34"><b class="wordmark">Trinity 2.0</b></span>
      <button class="profbtn" type="button" data-profile aria-label="เปิดโปรไฟล์ เติมเงิน และตั้งค่า เงินพร้อมลงทุน ${nf(walletState().bal)} บาท"><span class="av" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="7.5" r="3.6" fill="currentColor"/><path d="M3.8 19c.6-4 3.5-6 7.2-6s6.6 2 7.2 6" fill="currentColor"/></svg></span><span class="who"><b class="num">฿${nf(walletState().bal)}</b></span></button></header>
    ${bannerHTML()}
    <section class="hero bsearch" aria-label="ค้นหาหุ้นจากแบรนด์">
      <h1>หุ้นของแบรนด์ที่คุณใช้ทุกวัน</h1>
      <div class="search"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12.3 12.3L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="find" type="search" aria-label="ค้นหาด้วยชื่อแบรนด์หรือชื่อหุ้น" placeholder="ลองพิมพ์ เซเว่น, AIS, คาเฟ่อเมซอน" autocomplete="off" aria-controls="findres"></div><div class="findres" id="findres" aria-live="polite" hidden></div>
      <div class="brands">${pick.map(id => `<button type="button" data-open="${id}">${esc(IPOS[id].brand.split(' · ')[0])}<b>${IPOS[id].ticker}</b></button>`).join('')}</div>
    </section>
    <div class="sec-title"><h2>หุ้นของแบรนด์ดัง</h2><em>${ids.length} ตัว · งบจริงปี 2568</em></div>
    <div class="cats" role="group" aria-label="กรองตามหมวด">${CATS.map(([k, l], i) => `<button type="button" data-cat-btn="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}<button type="button" data-cat-btn="watch" aria-pressed="false">★ ที่ติดตาม${state.watchS.length ? ' ' + state.watchS.length : ''}</button></div>
    <p class="sgnkey"><span class="sgn ok">ควรรู้ 0</span> ยังไม่เจอ <span class="sgn warn">ควรรู้ 2</span> มีเรื่องควรระวัง <span class="sgn crit">ควรรู้ 2</span> มีเรื่องรุนแรง</p>
    <p class="asof">${typeof srcLine === "function" ? srcLine() : `ราคา ณ ${LIVE.asof} · สแนปช็อตจาก SET ไม่ใช่เรียลไทม์`}</p>
    <div class="slist" id="stocklist">${ids.map(stockRow).join('')}</div>
    <div class="noresult" id="noresult" hidden>ยังไม่มีหุ้นนี้ในเดโม ลองพิมพ์ชื่อแบรนด์อื่น</div>
    <div class="sec-title"><h2>ศัพท์หุ้นใน 10 วิ</h2><em>แตะเพื่ออ่าน</em></div>
    <div class="group gloss">${GLOSS.map(([t, hint, body]) => `<details><summary>${esc(t)} <span>${esc(hint)}</span></summary><p>${esc(body)}</p></details>`).join('')}</div>
    ${projectNotesHTML()}
    <p class="disclaimer">ป้าย "ควรรู้" นับจาก 6 เรื่องที่ Trinity 2.0 ตรวจจากงบและข่าวที่เผยแพร่ (ดูวงแหวนเต็มในการ์ดหุ้นแต่ละตัว) การ์ดเป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่คำแนะนำการลงทุน</p>`;
}



/* mobile only: the presentation notes that sit beside the phone on a computer, at the end of the home page */
function projectNotesHTML(){
  return `<section class="pnotes" aria-labelledby="pn-h">
    <p class="pn-kick">Future Finance Innovation Hackathon 2026 · Invest Like Gen Z</p>
    <h2 id="pn-h">เกี่ยวกับโปรเจกต์ Trinity 2.0</h2>
    <p class="pn-pitch">เริ่มจากแบรนด์ที่คุณใช้ทุกวัน แล้วอ่านหุ้นของบริษัทนั้นให้เข้าใจใน 1 นาที</p>
    <div class="pn-list">${STEPS.map((s, i) => { const n = NOTES[i]; return n ? `<details class="fold"><summary><span><em class="num">${i + 1}</em> ${s.label} · ${esc(n.title)}</span>${SMALL_CHEV}</summary>
      <div class="pn-body"><div class="crit-tags">${n.tags.map(t => `<span>${t}</span>`).join('')}</div><ul>${n.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <button type="button" class="ghostbtn" data-pnstep="${i}">เปิดหน้านี้ในแอป</button></div></details>` : ''; }).join('')}</div>
    <p class="pn-foot">ตัวเลขทั้งหมดมาจากงบปี 2568 และข่าวที่เผยแพร่ พร้อมลิงก์ที่มา ปีที่คำนวณย้อนบอกไว้ในการ์ด การ์ดไม่ใช่คำแนะนำการลงทุน</p>
  </section>`;
}
/* home banner: swipe or tap the dots; no autoplay so nothing moves on its own */
function bannerHTML(){
  const q = quizPassed();
  const slides = [
    {cls:'bn-owl', img:OWL, k:'คลิปสั้น · มีเสียง', t:'น้องฮูกสรุปบทวิเคราะห์ PTT', d:'ฟังจบใน 1 นาที จากบทวิเคราะห์ <span class="nw">บล.ทรีนีตี้</span>', cta:'ดูคลิป', attr:'data-reelof="news-intro"'},
    q ? {cls:'bn-quiz', img:OWL, k:'พร้อมแล้ว', t:'ผ่านด่านมือใหม่แล้ว ลองซื้อจำลองดู', d:'เริ่มจากหุ้นแบรนด์ที่ใช้ทุกวัน เงินจำลอง ไม่ใช่เงินจริง', cta:'เลือกหุ้น', attr:'data-jump="stocklist"'}
      : {cls:'bn-quiz', img:OWL, k:'มือใหม่เริ่มตรงนี้', t:'ด่านมือใหม่ 3 ข้อ ไม่ถึง 1 นาที', d:'ผ่านแล้วได้ป้ายติดโปรไฟล์ และซื้อจำลองได้', cta:'เริ่มเลย', attr:'data-goquiz'},
    {cls:'bn-cmp', img:OWL, k:'ฟีเจอร์ใหม่', t:'เทียบหุ้น 2 ตัว ทีละข้อ', d:'CBG กับ OSP ใครกำไรโต ใครหนี้น้อย ดูจากงบจริง', cta:'ลองเทียบ', attr:'data-gocmp="cbg"'}
  ];
  return `<section class="banner" aria-roledescription="carousel" aria-label="ข่าวและแนะนำ">
    <div class="bn-track" id="bntrack">${slides.map((x, i) => `<div class="bn ${x.cls}" role="group" aria-roledescription="slide" aria-label="${i + 1} จาก ${slides.length}"><button type="button" ${x.attr}><span class="bn-tx"><small>${x.k}</small><b>${x.t}</b><span>${x.d}</span><i class="bn-cta">${x.cta} ›</i></span><img src="${x.img}" alt="" width="84" height="84"></button></div>`).join('')}</div>
    <div class="bn-dots" role="group" aria-label="เลือกแผ่น">${slides.map((_, i) => `<button type="button" data-bn="${i}" aria-label="แผ่นที่ ${i + 1}" aria-current="${i === 0}"></button>`).join('')}</div></section>`;
}
