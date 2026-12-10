/* ================= Gen Z ideas (stock_app_genz_chat_export.md) =================
   1. Onboarding answers: brands picked and age band (18-19 / 20+), saved in this browser only.
   2. Buy by baht: pick 500 / 1,000 / 2,000 baht, the app works out how many shares fit (fee included).
   3. Lifestyle converter: shows an amount as cups of coffee, at an assumed 60 baht a cup.
   4. Anti-FOMO: when a price moved a lot (5% in a day or 10% in a month), show both sides before buying.
   5. Time machine: a made-up 24-month market with a crash, replayed with 1,000 baht saved every month.
   Nothing here predicts a price. Every number that is not real says so on screen. */
var GZ_TH = {
  'gz.ob1t':'เลือกแบรนด์ที่คุณใช้บ่อย', 'gz.ob1d':'แตะได้ 1 ถึง 3 แบรนด์ แอปจะพาไปดูหุ้นของแบรนด์นั้นก่อน',
  'gz.ob2t':'การ์ดหุ้น 1 นาที', 'gz.ob2d':'ป้าย "ระวัง" บอกว่าเจอเรื่องต้องระวังกี่เรื่องจาก 6 เรื่องที่ตรวจ แตะเพื่ออ่านการ์ด ถ้าสงสัยถามน้องฮูก (AI) ได้ น้องฮูกให้ข้อมูลทั่วไป ไม่ใช่คำแนะนำการลงทุน และจะถามความยินยอมก่อนส่งคำถามครั้งแรก',
  'gz.ob3t':'รับเงินจำลอง 10,000 บาท', 'gz.ob3d':'ใช้ลองซื้อหุ้น กองทุน หรือทองได้เลย ไม่ใช่เงินจริง อายุเท่าไหร่ (ใช้บอกขั้นตอนเปิดบัญชีจริงเท่านั้น)',
  'gz.age1819':'18–19 ปี', 'gz.age20':'20 ปีขึ้นไป',
  'gz.byBaht':'ซื้อด้วยเงินเท่าไหร่', 'gz.byBahtHint':'เลือกงบ แอปคำนวณจำนวนหุ้นที่ซื้อได้ให้ (รวมค่าธรรมเนียมแล้ว)',
  'gz.bahtBtn':'{n} บาท', 'gz.tooLittle':'งบ {n} บาท ยังไม่พอซื้อ 1 หุ้น',
  'gz.fits':'{n} บาท ซื้อได้ {q} หุ้น ใช้จริง {c} บาท',
  'gz.life':'≈ กาแฟ {n} แก้ว (สมมติแก้วละ {p} บาท)',
  'gz.trendUp':'กระแสกำลังแรง: ราคาขึ้น {p}% ใน{span}', 'gz.trendDn':'ราคาลงแรง: ลง {p}% ใน{span}',
  'gz.day':'วันเดียว', 'gz.month':'1 เดือน', 'gz.why':'ทำไมคนพูดถึง', 'gz.risk':'ต้องระวังอะไร',
  'gz.noRisk':'การ์ดยังไม่พบเรื่องต้องระวัง แต่ราคาที่วิ่งแรงก็ย่อตัวแรงได้',
  'gz.calm':'ราคาที่วิ่งแรงไม่ได้บอกทิศทางต่อจากนี้ ลองรอ 1 วันแล้วอ่านการ์ดก่อนตัดสินใจ',
  'gz.mockPrice':'ราคาบนเว็บนี้เป็นข้อมูลจำลองสำหรับเดโม',
  'gz.tmTitle':'ย้อนเวลา: ออมทุกเดือนตอนตลาดตก', 'gz.tmChip':'ตลาดสมมติ',
  'gz.tmIntro':'ตลาดสมมติ 24 เดือน ที่ตกหนักเกือบ 40% แล้วค่อย ๆ ฟื้น คุณออมเดือนละ 1,000 บาททุกเดือน ไม่ใช่ข้อมูลจริง และไม่ใช่การทำนาย',
  'gz.tmMonth':'เดือนที่ {m} / {n}', 'gz.tmPlay':'เล่น', 'gz.tmStop':'หยุด', 'gz.tmMarket':'ดัชนีตลาด',
  'gz.tmIn':'ใส่ไปแล้ว', 'gz.tmNow':'มูลค่าตอนนี้', 'gz.tmPl':'กำไร/ขาดทุน',
  'gz.tmWorst':'จุดที่แย่ที่สุด: เดือนที่ {m} ติดลบ {p}%',
  'gz.tmLesson':'ตอนตลาดตก เงิน 1,000 บาทซื้อได้หลายหน่วยขึ้น พอตลาดฟื้น หน่วยเหล่านั้นช่วยให้พอร์ตกลับมาเร็วกว่าดัชนี แต่ระหว่างทางพอร์ตติดลบได้นานหลายเดือน ตลาดจริงอาจไม่ฟื้นเร็วแบบนี้',
  'gz.tmEntry':'ย้อนเวลา: ถ้าออมเดือนละ 1,000 ตอนตลาดตก', 'gz.tmEntrySub':'ดูพอร์ตแกว่งใน 24 เดือนสมมติ จบในไม่กี่วินาที',
  'gz.pTitle':'อายุต่ำกว่า 20 ปี ต้องให้ผู้ปกครองยินยอม',
  'gz.pSteps':'ขอหนังสือยินยอมจากพ่อแม่หรือผู้ปกครอง|สำเนาบัตรประชาชนของผู้ปกครอง|ทะเบียนบ้านหรือเอกสารที่แสดงความสัมพันธ์|ผู้ปกครองอาจต้องเซ็นเอกสารเปิดบัญชีด้วย',
  'gz.pNote':'เอกสารจริงเป็นไปตามที่ บล. กำหนด ระหว่างนี้ฝึกในแอปได้เต็มที่',
  'gz.p20':'อายุ 20 ปีขึ้นไป เปิดบัญชีด้วยตัวเองได้',
  'gz.pAsk':'อายุเท่าไหร่ (ใช้บอกขั้นตอนเท่านั้น ไม่ส่งออกจากเครื่อง)'
};
var GZ_EN = {
  'gz.ob1t':'Pick brands you use', 'gz.ob1d':'Tap 1 to 3. The app shows those brands\' stocks first.',
  'gz.ob2t':'The 1-minute stock card', 'gz.ob2d':'The "Watch" badge counts warnings found out of 6 checks. Tap to read the card, or ask Nong Hook (AI). It gives general information, not investment advice, and asks your consent before the first question.',
  'gz.ob3t':'Get 10,000 demo baht', 'gz.ob3d':'Try buying stocks, funds or gold. Not real money. How old are you? (Only used to show the real account steps.)',
  'gz.age1819':'18–19', 'gz.age20':'20 or older',
  'gz.byBaht':'How much to spend', 'gz.byBahtHint':'Pick a budget and the app works out the shares (fee included).',
  'gz.bahtBtn':'{n} baht', 'gz.tooLittle':'{n} baht is not enough for 1 share',
  'gz.fits':'{n} baht buys {q} shares, costing {c} baht',
  'gz.life':'≈ {n} cups of coffee (at an assumed {p} baht a cup)',
  'gz.trendUp':'Moving fast: up {p}% in {span}', 'gz.trendDn':'Falling fast: down {p}% in {span}',
  'gz.day':'one day', 'gz.month':'1 month', 'gz.why':'Why people talk about it', 'gz.risk':'What to watch',
  'gz.noRisk':'The card found no warnings, but a fast rise can drop just as fast.',
  'gz.calm':'A fast move says nothing about what comes next. Wait a day and read the card before deciding.',
  'gz.mockPrice':'Prices on this site are made up for the demo.',
  'gz.tmTitle':'Time machine: saving monthly through a crash', 'gz.tmChip':'Made-up market',
  'gz.tmIntro':'A made-up 24-month market that falls almost 40% and slowly recovers. You save 1,000 baht every month. Not real data and not a prediction.',
  'gz.tmMonth':'Month {m} / {n}', 'gz.tmPlay':'Play', 'gz.tmStop':'Stop', 'gz.tmMarket':'Market index',
  'gz.tmIn':'Put in', 'gz.tmNow':'Worth now', 'gz.tmPl':'Gain/loss',
  'gz.tmWorst':'Worst point: month {m}, down {p}%',
  'gz.tmLesson':'When the market falls, 1,000 baht buys more units. When it recovers, those units help the portfolio come back faster than the index. But it can stay in the red for months, and a real market may not recover this fast.',
  'gz.tmEntry':'Time machine: saving 1,000 a month through a crash', 'gz.tmEntrySub':'Watch a portfolio swing over 24 made-up months',
  'gz.pTitle':'Under 20: a parent or guardian must agree',
  'gz.pSteps':'A consent letter from a parent or guardian|A copy of the parent\'s ID card|House registration or a paper showing the relationship|The parent may need to sign the account forms too',
  'gz.pNote':'The broker sets the real paperwork. Meanwhile, practise in the app as much as you like.',
  'gz.p20':'20 or older: you can open an account yourself.',
  'gz.pAsk':'How old are you? (Only used to show the steps. Stays on this device.)'
};
if (typeof I18N !== 'undefined'){ Object.assign(I18N.th, GZ_TH); Object.assign(I18N.en, GZ_EN); }

/* ---------- 1. onboarding answers ---------- */
var OB_KEY = 'trinity.onboard.v1';
function obGet(){
  try { const o = JSON.parse(localStorage.getItem(OB_KEY) || '{}') || {}; return {age:o.age === '18-19' || o.age === '20+' ? o.age : '', brands:Array.isArray(o.brands) ? o.brands.slice(0, 3) : []}; }
  catch(e){ return {age:'', brands:[]}; }
}
function obSet(patch){ const o = {...obGet(), ...patch}; try { localStorage.setItem(OB_KEY, JSON.stringify(o)); } catch(e){} return o; }
function ageBtns(){
  const a = obGet().age;
  return `<div class="gzAge" role="group">${[['18-19', 'gz.age1819'], ['20+', 'gz.age20']].map(([v, k]) => `<button type="button" class="chipbtn" data-age="${v}" aria-pressed="${a === v}">${t(k)}</button>`).join('')}</div>`;
}
function brandChips(){
  const ids = typeof IPOS !== 'undefined' ? Object.keys(IPOS) : [], on = obGet().brands;
  return `<div class="gzBrands">${ids.map(id => `<button type="button" class="chipbtn" data-obbrand="${esc(id)}" aria-pressed="${on.includes(id)}">${esc(IPOS[id].brand)}</button>`).join('')}</div>`;
}
/* open-account page: what an 18-19 year old needs, per Thai law (under 20 is a minor) */
function parentCard(){
  const a = obGet().age;
  if (!a) return `<div class="card gzParent"><b>${t('gz.pAsk')}</b>${ageBtns()}</div>`;
  if (a === '20+') return `<div class="card gzParent"><p class="small" style="margin:0">${t('gz.p20')}</p>${ageBtns()}</div>`;
  return `<div class="card gzParent warnbox"><b>${t('gz.pTitle')}</b><ol class="small">${t('gz.pSteps').split('|').map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="small muted" style="margin:0">${t('gz.pNote')}</p>${ageBtns()}</div>`;
}

/* ---------- 2. buy by baht ---------- */
var GZ_AMTS = [500, 1000, 2000];
function sharesFor(amount, price, fee){
  if (!(amount > 0) || !(price > 0) || !isFinite(amount) || !isFinite(price)) return null;
  const f = fee > 0 ? fee : 0, cost = q => Math.round(q * price * (1 + f) * 100) / 100;
  let q = Math.floor(amount / (price * (1 + f)));
  while (q > 0 && cost(q) > amount) q--;
  return {qty:q, cost:cost(q)};
}
function bahtCard(price, fee){
  return `<div class="card gzBaht"><b>${t('gz.byBaht')}</b><p class="hintline" style="margin:2px 0 8px">${t('gz.byBahtHint')}</p>
    <div class="quick">${GZ_AMTS.map(n => { const s = sharesFor(n, price, fee);
      return s && s.qty ? `<button type="button" data-setq="${s.qty}" data-gzamt="${n}">${t('gz.bahtBtn', {n:n.toLocaleString('en-US')})}</button>` : `<button type="button" disabled title="${t('gz.tooLittle', {n})}">${t('gz.bahtBtn', {n:n.toLocaleString('en-US')})}</button>`; }).join('')}</div>
    <p class="hintline" id="gzfits" aria-live="polite"></p></div>`;
}

/* ---------- 3. lifestyle converter ---------- */
var CUP = 60;
function lifeText(amount){
  if (!(amount > 0) || !isFinite(amount)) return '';
  return t('gz.life', {n:Math.max(1, Math.round(amount / CUP)).toLocaleString('en-US'), p:CUP});
}

/* ---------- 4. anti-FOMO ---------- */
function trendInfo(day, month){
  if (isFinite(day) && Math.abs(day) >= 5) return {dir:day > 0 ? 'up' : 'dn', pct:Math.abs(day), span:'day'};
  if (isFinite(month) && Math.abs(month) >= 10) return {dir:month > 0 ? 'up' : 'dn', pct:Math.abs(month), span:'month'};
  return null;
}
function trendCard(ipo, day, month, mock){
  const tr = trendInfo(day, month); if (!tr || !ipo) return '';
  const head = t(tr.dir === 'up' ? 'gz.trendUp' : 'gz.trendDn', {p:Math.round(tr.pct * 10) / 10, span:t(tr.span === 'day' ? 'gz.day' : 'gz.month')});
  const pros = (ipo.strengths || []).slice(0, 2), cons = (ipo.signals || []).slice(0, 2).map(s => s.title);
  return `<div class="card gzTrend ${tr.dir}" role="note"><b>${esc(head)}</b>
    <div class="gzSides"><div><h4>${t('gz.why')}</h4><ul class="small">${pros.map(x => `<li>${esc(x)}</li>`).join('') || '<li>–</li>'}</ul></div>
    <div><h4>${t('gz.risk')}</h4>${cons.length ? `<ul class="small">${cons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="small">${t('gz.noRisk')}</p>`}</div></div>
    <p class="small muted" style="margin:6px 0 0">${t('gz.calm')}${mock ? ' ' + t('gz.mockPrice') : ''}</p></div>`;
}
function trendFor(ipo){
  if (!ipo || typeof LIVE === 'undefined') return '';
  const q = LIVE.th && LIVE.th[ipo.ticker], day = q ? q.p : NaN;
  let month = NaN, mock = true;
  if (typeof stockSeries === 'function'){
    const s = stockSeries(ipo.ticker), m = sliceRange(s.series, '1M'); mock = s.mock;
    if (m.length > 1 && m[0].v > 0) month = (m[m.length - 1].v / m[0].v - 1) * 100;
  }
  return trendCard(ipo, day, month, mock);
}

/* ---------- 5. time machine ---------- */
var TM_PATH = [100, 104, 101, 96, 88, 79, 70, 64, 62, 66, 63, 68, 72, 70, 76, 80, 78, 84, 88, 91, 89, 95, 99, 104];
function dcaReplay(path, monthly){
  if (!Array.isArray(path) || !path.length || !(monthly > 0)) return [];
  let units = 0;
  return path.map((p, i) => { units += monthly / p; return {m:i + 1, price:p, units, invested:monthly * (i + 1), value:units * p}; });
}
function tmWorst(rows){
  let w = {m:0, pct:0};
  rows.forEach(r => { const pct = (r.value / r.invested - 1) * 100; if (pct < w.pct) w = {m:r.m, pct}; });
  return w;
}
function tmBody(m){
  const rows = dcaReplay(TM_PATH, 1000), n = TM_PATH.length, i = Math.max(1, Math.min(n, m | 0)), r = rows[i - 1];
  const pl = r.value - r.invested, w = tmWorst(rows.slice(0, i)), fmt0 = x => Math.round(x).toLocaleString('en-US');
  const W = 320, H = 120, seg = TM_PATH.slice(0, i);
  const lo = 55, hi = 110, x = k => (k * W / (n - 1)).toFixed(1), y = v => ((hi - v) / (hi - lo) * H).toFixed(1);
  const d = seg.map((v, k) => (k ? 'L' : 'M') + x(k) + ' ' + y(v)).join(' ');
  return `<p class="small" style="margin:0 0 6px"><b>${t('gz.tmMonth', {m:i, n})}</b> · ${t('gz.tmMarket')} ${r.price}</p>
    <svg class="pchart ${r.price >= 100 ? 'up' : 'dn'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('gz.tmMarket')}"><path d="${d}"/></svg>
    <div class="metric"><span>${t('gz.tmIn')}</span><b class="num">${fmt0(r.invested)}</b></div>
    <div class="metric"><span>${t('gz.tmNow')}</span><b class="num">${fmt0(r.value)}</b></div>
    <div class="metric"><span>${t('gz.tmPl')}</span><b class="num ${pl < 0 ? 'neg' : 'pos'}">${pl < 0 ? '−' : '+'}${fmt0(Math.abs(pl))}</b></div>
    ${w.m ? `<p class="hintline">${t('gz.tmWorst', {m:w.m, p:Math.round(-w.pct * 10) / 10})}</p>` : ''}`;
}
function tmScreen(){
  const n = TM_PATH.length, m = state.tmM || 1;
  const top = typeof pageTop === 'function' ? pageTop(t('gz.tmTitle'), t('gz.tmChip')) : `<h2>${t('gz.tmTitle')}</h2><span>${t('gz.tmChip')}</span>`;
  return top + `<div class="buywrap"><div class="card gzTm"><p class="small muted" style="margin:0 0 10px">${t('gz.tmIntro')}</p>
    <input type="range" id="tmr" class="wiRange" min="1" max="${n}" step="1" value="${m}" aria-label="${t('gz.tmMonth', {m, n})}">
    <button type="button" class="ghostbtn" data-tmplay>${t('gz.tmPlay')}</button>
    <div id="tmbody">${tmBody(m)}</div></div>
    <div class="card warnbox small">${t('gz.tmLesson')}</div></div>`;
}
function tmEntry(){ return `<button type="button" class="duecard gzTmEntry" data-tm><b>${t('gz.tmEntry')}</b><small>${t('gz.tmEntrySub')}</small></button>`; }
var TM_TIMER = 0;
function tmPaint(m){
  state.tmM = m; const b = document.getElementById('tmbody'), r = document.getElementById('tmr');
  if (b) b.innerHTML = tmBody(m); if (r){ r.value = m; r.setAttribute('aria-label', t('gz.tmMonth', {m, n:TM_PATH.length})); }
}
function tmStop(){ clearInterval(TM_TIMER); TM_TIMER = 0; const p = document.querySelector('[data-tmplay]'); if (p) p.textContent = t('gz.tmPlay'); }
if (typeof PORT_SCREENS !== 'undefined') PORT_SCREENS.tm = tmScreen;

/* ---------- events (document level, so they survive rerenders) ---------- */
if (typeof document !== 'undefined'){
  document.addEventListener('click', e => {
    const tg = e.target && e.target.closest ? e.target : null; if (!tg) return;
    const age = tg.closest('[data-age]');
    if (age){ obSet({age:age.dataset.age}); document.querySelectorAll('[data-age]').forEach(b => b.setAttribute('aria-pressed', b.dataset.age === age.dataset.age));
      if ((state.screen === 'open' || state.screen === 'profile') && typeof rerender === 'function' && !document.querySelector('.tour')) rerender(true); return; }
    const br = tg.closest('[data-obbrand]');
    if (br){ let on = obGet().brands; const id = br.dataset.obbrand;
      on = on.includes(id) ? on.filter(x => x !== id) : on.concat(id).slice(-3); obSet({brands:on});
      document.querySelectorAll('[data-obbrand]').forEach(b => b.setAttribute('aria-pressed', on.includes(b.dataset.obbrand))); return; }
    const amt = tg.closest('[data-gzamt]');
    if (amt){ const f = document.getElementById('gzfits'), q = +amt.dataset.setq, ipo = IPOS[state.ipo];
      if (f && ipo){ const s = sharesFor(+amt.dataset.gzamt, ipo.simPrice, typeof FEE !== 'undefined' ? FEE : 0); f.textContent = t('gz.fits', {n:(+amt.dataset.gzamt).toLocaleString('en-US'), q, c:nf(s.cost)}); } }
    if (tg.closest('[data-tm]')){ tmStop(); go({screen:'tm', tmM:1, back:{screen:state.screen, pt:state.pt}}); return; }
    if (tg.closest('[data-tmplay]')){
      if (TM_TIMER) return tmStop();
      let m = (state.tmM || 1) >= TM_PATH.length ? 1 : state.tmM || 1; tmPaint(m);
      tg.closest('[data-tmplay]').textContent = t('gz.tmStop');
      TM_TIMER = setInterval(() => { if (state.screen !== 'tm' || m >= TM_PATH.length) return tmStop(); tmPaint(++m); }, 350);
    }
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'tmr'){ tmStop(); tmPaint(+e.target.value); } });
}
