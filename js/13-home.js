const CATS = [['all','ทั้งหมด'],['food','กินดื่ม'],['shop','ช้อป'],['tech','มือถือ เน็ต'],['life','ไลฟ์สไตล์']];
function tileHTML(ipo){
  const n = foundCount(ipo), crit = Object.values(ipo.checks).includes('crit');
  const tone = n === 0 ? 'ok' : crit ? 'crit' : 'warn';
  return `<button class="tile" type="button" data-open="${ipo.id}" data-cat="${ipo.cat}" data-find="${esc((ipo.brand + ' ' + ipo.ticker + ' ' + ipo.name).toLowerCase())}">
    <span class="tile-top">${ring(ipo, 40)}<span class="tick">${ipo.ticker}</span></span>
    <b>${esc(ipo.brand)}</b>
    <span class="tile-what">${esc(ipo.sector)}</span>
    <span class="tile-flag ${tone}"><i></i>${n ? 'ควรรู้ ' + n + ' เรื่อง' : 'ไม่พบเรื่องต้องระวัง'}</span>
  </button>`;
}
function home(){
  const ids = Object.keys(IPOS), pick = ['cpall','advanc','or','cbg'];
  return `
    <header class="bhead"><span class="bbrand"><img src="${MARK}" alt="" width="34" height="34"><b class="wordmark">Trinity 2.0</b></span>
      <button class="bav" type="button" data-profile aria-label="เปิดโปรไฟล์ เติมเงิน และตั้งค่า"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="7.5" r="3.6" fill="currentColor"/><path d="M3.8 19c.6-4 3.5-6 7.2-6s6.6 2 7.2 6" fill="currentColor"/></svg></button></header>
    <section class="bbal" aria-label="เงินและพอร์ตจำลอง">${(T => `<span class="m">เงินพร้อมลงทุน (จำลอง)</span><b class="num big">฿${nf(T.cash)}</b><span class="m num">ลงทุนอยู่ ฿${nf(T.inv)} · รวม ฿${nf(T.inv + T.cash)}</span>`)(portTotals())}
      <div class="bbtns"><button class="btn" type="button" data-goport="all">ทรัพย์สินของฉัน</button><button class="ghostbtn" type="button" data-gotx>ธุรกรรม</button></div></section>
    <section class="hero bsearch" aria-label="ค้นหาหุ้นจากแบรนด์">
      <h1>หุ้นของแบรนด์ที่คุณใช้ทุกวัน</h1>
      <div class="search"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12.3 12.3L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="find" type="search" aria-label="ค้นหาด้วยชื่อแบรนด์หรือชื่อหุ้น" placeholder="ลองพิมพ์ เซเว่น, AIS, คาเฟ่อเมซอน" autocomplete="off" aria-controls="findres"></div><div class="findres" id="findres" aria-live="polite" hidden></div>
      <div class="brands">${pick.map(id => `<button type="button" data-open="${id}">${esc(IPOS[id].brand.split(' · ')[0])}<b>${IPOS[id].ticker}</b></button>`).join('')}</div>
    </section>
    <button class="promo" type="button" data-reelof="news-intro"><img src="${OWL}" alt="" width="56" height="56"><span><b>น้องฮูกสรุปบทวิเคราะห์ PTT</b><span>คลิปสั้นมีเสียง จากบทวิเคราะห์ บล.ทรีนีตี้</span></span><span class="play" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M4 2.5l7.5 4.5L4 11.5z" fill="currentColor"/></svg></span></button>
    <div class="sec-title"><h2>หุ้นยอดนิยมวันนี้</h2><button class="textbtn" type="button" data-mkt-rec>ดูทั้งหมด</button></div>
    <div class="slist">${popularOwly().slice(0, 3).map(popRow).join('')}</div>
    <div class="sec-title"><h2>หุ้นของแบรนด์ดัง</h2><em>${ids.length} ตัว · งบจริงปี 2568</em></div>
    <div class="cats" role="group" aria-label="กรองตามหมวด">${CATS.map(([k, l], i) => `<button type="button" data-cat-btn="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}<button type="button" data-cat-btn="watch" aria-pressed="false">★ ที่ติดตาม${state.watchS.length ? ' ' + state.watchS.length : ''}</button></div>
    <p class="asof">ราคา ณ ${LIVE.asof} · สแนปช็อตจาก SET ไม่ใช่เรียลไทม์</p>
    <div class="slist" id="stocklist">${ids.map(stockRow).join('')}</div>
    <div class="noresult" id="noresult" hidden>ยังไม่มีหุ้นนี้ในเดโม ลองพิมพ์ชื่อแบรนด์อื่น</div>
    <div class="sec-title"><h2>ศัพท์หุ้นใน 10 วิ</h2><em>แตะเพื่ออ่าน</em></div>
    <div class="group gloss">${GLOSS.map(([t, hint, body]) => `<details><summary>${esc(t)} <span>${esc(hint)}</span></summary><p>${esc(body)}</p></details>`).join('')}</div>
    <p class="disclaimer">วงแหวน 6 ช่องคือ 6 เรื่องที่ Trinity 2.0 ตรวจจากงบและข่าวที่เผยแพร่ การ์ดเป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่คำแนะนำการลงทุน</p>`;
}


