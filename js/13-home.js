const CATS = ['all', 'food', 'shop', 'tech', 'life'].map(k => [k, 'cat.' + k]);
function tileHTML(ipo){
  const n = foundCount(ipo), crit = Object.values(ipo.checks).includes('crit');
  const tone = n === 0 ? 'ok' : crit ? 'crit' : 'warn';
  return `<button class="tile" type="button" data-open="${ipo.id}" data-cat="${ipo.cat}" data-find="${esc((ipo.brand + ' ' + ipo.ticker + ' ' + ipo.name).toLowerCase())}">
    <span class="tile-top">${ring(ipo, 40)}<span class="tick">${ipo.ticker}</span></span>
    <b>${esc(ipo.brand)}</b>
    <span class="tile-what">${esc(ipo.sector)}</span>
    <span class="tile-flag ${tone}"><i></i>${n ? t('sgn.know', {n}) : t('sgn.okShort')}</span>
  </button>`;
}
function home(){
  const ids = Object.keys(IPOS), pick = ['cpall','advanc','or','cbg'];
  return `
    <header class="bhead"><span class="bbrand"><img src="${MARK}" alt="" width="34" height="34"><b class="wordmark">Trinity 2.0</b></span>
      <button class="profbtn" type="button" data-profile aria-label="${t('home.profile', {bal:nf(walletState().bal)})}"><span class="av" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="7.5" r="3.6" fill="currentColor"/><path d="M3.8 19c.6-4 3.5-6 7.2-6s6.6 2 7.2 6" fill="currentColor"/></svg></span><span class="who"><b class="num">฿${nf(walletState().bal)}</b></span></button></header>
    <section class="hero bsearch" aria-label="ค้นหาหุ้นจากแบรนด์">
      <h1>${t('home.h1')}</h1>
      <div class="search"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12.3 12.3L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="find" type="search" aria-label="${t('home.searchAria')}" placeholder="${t('home.searchPh')}" autocomplete="off" aria-controls="findres"></div><div class="findres" id="findres" aria-live="polite" hidden></div>
    </section>
    ${typeof pathCardHTML === 'function' ? pathCardHTML() + recentHTML() : ''}
    ${bannerHTML()}
    <div class="sec-title"><h2>${t('home.brands')}</h2><em>${t('home.brandsSub', {n:ids.length})}</em></div>
    <div class="cats" role="group" aria-label="${t('home.catAria')}">${CATS.map(([k, l], i) => `<button type="button" data-cat-btn="${k}" aria-pressed="${i === 0}">${t(l)}</button>`).join('')}<button type="button" data-cat-btn="watch" aria-pressed="false">${t('cat.watch')}${state.watchS.length ? ' ' + state.watchS.length : ''}</button></div>
    <p class="sgnkey" aria-hidden="true"><span class="sgn ok">${SGN_ICON.ok}${t('sgn.ok')}</span> <span class="sgn warn">${SGN_ICON.warn}${t('sgn.warn')}</span> <span class="sgn crit">${SGN_ICON.crit}${t('sgn.crit')}</span></p>
    <p class="asof">${typeof srcLine === "function" ? srcLine() : `ราคา ณ ${LIVE.asof} · สแนปช็อตจาก SET ไม่ใช่เรียลไทม์`}</p>
    <div class="slist" id="stocklist">${ids.map(stockRow).join('')}</div>
    <div class="noresult" id="noresult" hidden>${t('home.noresult')}</div>${LANG === 'en' ? `<p class="asof">${t('home.thaiData')}</p>` : ''}
    <div class="sec-title"><h2>${t('home.gloss')}</h2><em>${t('home.glossSub')}</em></div>
    <div class="group gloss">${(LANG === 'en' && typeof GLOSS_EN !== 'undefined' ? GLOSS_EN : GLOSS).map(([term, hint, body]) => `<details><summary>${esc(term)} <span>${esc(hint)}</span></summary><div class="glb">${body.split('\n').map(l => { const i = l.indexOf(':'); return i > 0 && i < 14 ? `<p><b>${esc(l.slice(0, i))}</b> ${esc(l.slice(i + 1).trim())}</p>` : `<p>${esc(l)}</p>`; }).join('')}</div></details>`).join('')}</div>
    ${projectNotesHTML()}
    <p class="disclaimer">${t('home.disclaimer')}</p>`;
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
    <p class="pn-foot">ราคาตลาดบนเว็บสาธารณะเป็นข้อมูลจำลองสำหรับเดโม ตัวเลขงบมาจากงบปี 2568 และข่าวที่เผยแพร่ พร้อมลิงก์ที่มา การ์ดไม่ใช่คำแนะนำการลงทุน</p>
  </section>`;
}
/* home banner: swipe or tap the dots; no autoplay so nothing moves on its own */
function bannerHTML(){
  const q = quizPassed();
  const slides = [
    {cls:'bn-owl', img:OWL, k:t('bn.k1'), t:t('bn.t1'), d:t('bn.d1'), cta:t('bn.c1'), attr:'data-reelof="news-intro"'},
    q ? {cls:'bn-quiz', img:OWL, k:t('bn.k2'), t:t('bn.t2'), d:t('bn.d2'), cta:t('bn.c2'), attr:'data-jump="stocklist"'}
      : {cls:'bn-quiz', img:OWL, k:t('bn.k3'), t:t('bn.t3'), d:t('bn.d3'), cta:t('bn.c3'), attr:'data-goquiz'},
    {cls:'bn-cmp', img:OWL, k:t('bn.k4'), t:t('bn.t4'), d:t('bn.d4'), cta:t('bn.c4'), attr:'data-gocmp="cbg"'}
  ];
  return `<section class="banner" aria-roledescription="carousel" aria-label="${t('bn.aria')}">
    <div class="bn-track" id="bntrack">${slides.map((x, i) => `<div class="bn ${x.cls}" role="group" aria-roledescription="slide" aria-label="${t('bn.slide', {i:i + 1, n:slides.length})}"><button type="button" ${x.attr}><span class="bn-tx"><small>${x.k}</small><b>${x.t}</b><span>${x.d}</span><i class="bn-cta">${x.cta} ›</i></span><img src="${x.img}" alt="" width="84" height="84"></button></div>`).join('')}</div>
    <div class="bn-dots" role="group" aria-label="${t('bn.pick')}">${slides.map((_, i) => `<button type="button" data-bn="${i}" aria-label="${t('bn.dot', {i:i + 1})}" aria-current="${i === 0}"></button>`).join('')}</div></section>`;
}
