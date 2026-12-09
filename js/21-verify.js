/* ================= Logic Layer check on every AI answer =================
   Rules only, no AI. It runs after the AI has finished and before anything is shown:
   1. every number in the answer must appear in the data the AI was given, or in the question
   2. every [F#] tag must name a fact that exists, and a stock-card answer that states numbers must cite at least one
   3. no buy/sell calls, price predictions or promised returns
   An answer that fails is never shown. The user sees what failed instead. */

/* the card as numbered facts, each with its source, so the AI can cite them as [F1], [F2] ... */
function factsOf(ipo){
  const f = [], add = (text, src) => f.push({id:'F' + (f.length + 1), text, src});
  const q = typeof LIVE !== 'undefined' && LIVE.th ? LIVE.th[ipo.ticker] : null;
  if (q) add(`ราคา ${ipo.ticker} ${q.l} บาท เปลี่ยนแปลง ${q.p > 0 ? '+' : ''}${q.p}% ข้อมูล ณ ${LIVE.asof} ไม่ใช่เรียลไทม์`, 'ราคาปิดจากตลาดหลักทรัพย์ฯ ณ ' + LIVE.asof);
  add(`${ipo.name} (${ipo.ticker}) แบรนด์ ${ipo.brand} ตลาด ${ipo.market} หมวด ${ipo.sector}: ${ipo.what}`, 'ข้อมูลบริษัท');
  ipo.kv.forEach(([l, v, u]) => add(`${l} ${v} ${u}`, ipo.fin.src));
  ipo.how.forEach(([a, b]) => add(`รายได้จาก${a}: ${b}`, ipo.fin.src));
  ipo.fin.metrics.forEach(([l, v]) => add(`${l}: ${v}`, ipo.fin.src));
  ipo.signals.forEach(s => add(`เรื่องที่ต้องระวัง: ${s.title}. ${s.text}`, s.src));
  ipo.strengths.forEach(s => add(`จุดแข็ง: ${s}`, ipo.fin.src));
  const label = {crit:'พบ รุนแรง', warn:'พบ', ok:'ไม่พบ', na:'ยังไม่มีข้อมูล'};
  add('ผลตรวจ 6 เรื่องเสี่ยง: ' + CHECKS.map(k => `${k.label} ${label[ipo.checks[k.key]]}`).join(', '), 'กฎคำนวณของ Trinity 2.0 (ไม่ใช้ AI)');
  CLAIMS.filter(c => c.stock === ipo.id).forEach(c => add(`ข่าว "${c.text}" ผลตรวจ: ${scoreClaim(c).verdict}`, 'ผลตรวจข่าวของ Trinity 2.0 จากหลายแหล่ง'));
  ipo.questions.forEach(s => add(`คำถามที่ควรถามก่อนตัดสินใจ: ${s}`, 'การ์ดของ Trinity 2.0'));
  return f;
}
const NOFACT_CARD = 'การ์ดนี้ยังไม่มีข้อมูลเรื่องนี้ ลองถามบริษัทหรือผู้แนะนำการลงทุน';
const NOFACT_APP = 'แอปยังไม่มีข้อมูลเรื่องนี้ ลองดูหนังสือชี้ชวน หรือถามบริษัทหรือ บลจ. โดยตรง';
const factsText = facts => facts.map(x => `${x.id} ${x.text} (ที่มา: ${x.src})`).join('\n');
const CITE_RULE = 'ทุกประโยคที่มีข้อเท็จจริงหรือตัวเลข ต้องต่อท้ายด้วยรหัสข้อเท็จจริงในวงเล็บเหลี่ยม เช่น [F3] หรือ [F3][F5] ห้ามใช้ตัวเลขที่ไม่มีในรายการ ห้ามคำนวณตัวเลขใหม่เอง ห้ามปัดเศษหรือแปลงหน่วย';

/* ---------- the checks ---------- */
const CITE_RE = /\[\s*(F\d+(?:\s*[,，]\s*F\d+)*)\s*\]/g;
const toArabic = s => String(s).replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d));
function numbersIn(s){
  const out = [];
  toArabic(s).replace(/\d[\d,]*(?:\.\d+)?/g, m => { const raw = m.replace(/,+$/, ''), n = parseFloat(raw.replace(/,/g, '')); if (!isNaN(n)) out.push({raw, n}); return m; });
  return out;
}
function allowedNumbers(...texts){
  const ok = new Set();
  for (let i = 0; i <= 10; i++) ok.add(i);               // counting words such as "3 ส่วน", "6 เรื่อง", list numbers
  for (let y = 2550; y <= 2575; y++){ ok.add(y); ok.add(y - 543); ok.add(y % 100); }   // a year names the period, it is not a claim
  texts.forEach(t => numbersIn(t).forEach(({n}) => {
    ok.add(n);
    if (n >= 2400 && n <= 2700 && Number.isInteger(n)){ ok.add(n % 100); ok.add(n - 543); }   // พ.ศ. 2568 = 68 = ค.ศ. 2025
  }));
  return ok;
}
/* phrases that turn information into advice. A phrase that is already in the card data itself is allowed. */
const ADVICE = [
  [/ควร(?:จะ)?(?:ซื้อ|ขาย|ถือ|เข้าซื้อ|ลงทุน)(?!หรือ)/, 'ชี้ให้ซื้อ ขาย หรือถือ'],
  [/น่า(?:ซื้อ|ลงทุน|เข้าซื้อ|สะสม)(?!หรือ)/, 'ชี้ว่าน่าซื้อ'],
  [/(?:ซื้อ|ขาย)(?:เลย|ทันที|ตอนนี้เลย)/, 'ชี้ให้ซื้อหรือขายทันที'],
  [/ราคา[^\s.。]{0,15}(?:จะ|น่าจะ|คาดว่าจะ)\s?(?:ขึ้น|ลง|แตะ|ไปถึง|พุ่ง|ร่วง)/, 'ทำนายราคา'],
  [/เป้า(?:หมาย)?ราคา|ราคาเป้าหมาย/, 'ให้เป้าราคา'],
  [/(?:การันตี|รับประกัน)(?:กำไร|ผลตอบแทน)|(?:กำไร|ผลตอบแทน)[^\n。]{0,20}แน่นอน|ไม่มีทางขาดทุน/, 'รับประกันผลตอบแทน'],
];
const ECHO = ['คุณคือผู้ช่วย', 'คุณคือน้องฮูก', 'ห้ามทักทาย', 'เฉพาะเมื่อ', 'ข้อเท็จจริงข้อไหน', 'รหัสข้อเท็จจริง', 'ประโยคนี้ประโยคเดียว', 'ห้ามใช้ตัวเลขที่ไม่มี'];
function verifyAnswer(answer, {data, question, facts, needCite}){
  const problems = [], ids = new Map((facts || []).map(f => [f.id, f])), cited = [];
  /* 2. citations */
  answer.replace(CITE_RE, (m, list) => { list.split(/[,，]/).map(s => s.trim()).forEach(id => { if (!ids.has(id)) problems.push(`อ้างที่มา [${id}] ที่ไม่มีอยู่จริง`); else if (!cited.includes(id)) cited.push(id); }); return m; });
  /* 1. numbers, with citation tags taken out first */
  const plain = answer.replace(CITE_RE, ' ');
  const ok = allowedNumbers(String(data).replace(/F\d+/g, ' '), question), bad = [];
  numbersIn(plain).forEach(({raw, n}) => { if (!ok.has(n) && !bad.includes(raw)) bad.push(raw); });
  if (bad.length) problems.push(`ตัวเลข ${bad.slice(0, 3).join(', ')} ไม่มีในข้อมูลที่ AI ได้รับ`);
  if (needCite && !cited.length && numbersIn(plain).some(({n}) => n > 10)) problems.push('ใช้ตัวเลขโดยไม่บอกที่มา');
  /* each tag must actually hold the numbers written just before it: "กำไรลดลง 18.4% [F8]" fails if F8 has no 18.4 */
  if (!bad.length){
    /* tags written side by side, like [F3][F4], cover the sentence together */
    const re = new RegExp('(?:' + CITE_RE.source + '\\s*)+', 'g'); let last = 0, m;
    while ((m = re.exec(answer))){
      const seg = answer.slice(last, m.index).split(/\n|\]/).pop(), tags = (m[0].match(/F\d+/g) || []).filter(id => ids.has(id));
      last = re.lastIndex;
      if (!tags.length) continue;
      const own = allowedNumbers(...tags.map(id => ids.get(id).text));
      const miss = numbersIn(seg).filter(({n}) => !own.has(n)).map(x => x.raw);
      if (miss.length) problems.push(`ตัวเลข ${miss.slice(0, 2).join(', ')} ไม่อยู่ในที่มาที่อ้าง ${tags.map(id => '[' + id + ']').join('')}`);
    }
  }
  /* 4. the AI read its own instructions back, or tagged facts it never used */
  if (ECHO.some(s => answer.includes(s))) problems.push('ทวนคำสั่งของระบบแทนการตอบ');
  if (cited.length > 6) problems.push(`อ้างที่มา ${cited.length} ข้อ มากเกินกว่าที่ใช้ตอบจริง`);
  /* 3. advice */
  ADVICE.forEach(([re, what]) => { if (re.test(answer) && !re.test(data)) problems.push('มีถ้อยคำที่' + what); });
  return {ok: !problems.length, problems, cited: cited.map(id => ids.get(id))};
}

/* ---------- showing the result ---------- */
const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STOP_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 4.6v4.2M8 11.2v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* a stored assistant message: {role, content, checked:{ok, problems, cites:[{text, src}]}} */
function checkedMessage(text, v){
  return v.ok
    ? {role:'assistant', content:text, checked:{ok:true, problems:[], cites:v.cited.map(f => ({id:f.id, text:f.text, src:f.src}))}}
    : {role:'assistant', content:'(คำตอบนี้ไม่ผ่านการตรวจ จึงไม่ได้แสดง)', checked:{ok:false, problems:v.problems, cites:[]}};
}
function bubbleHTML(m){
  if (m.role === 'user') return `<div class="bubble me">${esc(m.content)}</div>`;
  const c = m.checked;
  if (!c) return `<div class="bubble ai">${esc(m.content)}</div>`;
  if (!c.ok) return `<div class="bubble ai blocked"><b>น้องฮูกตอบคำถามนี้จากข้อมูลที่มีไม่ได้</b><span class="vline">ลองถามใหม่ หรือกดคำถามแนะนำด้านบน</span><span class="vchk bad">${STOP_SVG}ระบบตรวจพบ: ${esc(c.problems.join(' · '))}</span></div>`;
  const order = c.cites.map(x => x.id);
  const body = esc(m.content).replace(CITE_RE, (mm, list) => list.split(/[,，]/).map(s => s.trim()).map(id => order.includes(id) ? `<sup class="cn">${order.indexOf(id) + 1}</sup>` : '').join('')).replace(/[ \t]+(<sup)/g, '$1').trim();
  const src = c.cites.length ? `<details class="vsrc"><summary>ที่มา ${c.cites.length} รายการ</summary><ol>${c.cites.map(x => `<li>${esc(x.text)}<span>${esc(x.src)}</span></li>`).join('')}</ol></details>` : '';
  const hasNum = numbersIn(m.content.replace(CITE_RE, ' ')).some(({n}) => n > 10);
  const badge = c.rule ? 'ตอบจากกฎของแอป ไม่ได้ส่งให้ AI' : hasNum ? 'ตรวจแล้ว: ตัวเลขตรงกับข้อมูลในแอป' : 'ตรวจแล้ว: ไม่มีถ้อยคำชี้ซื้อขาย';
  return `<div class="bubble ai">${body}<span class="vchk ok">${CHECK_SVG}${badge}</span>${src}</div>`;
}

/* ---------- PDPA guard on what leaves the device ----------
   Rules only. A question that looks like it holds personal data is never sent to the AI. */
const PII = [
  [/(?<!\d)\d[ -]?\d{4}[ -]?\d{5}[ -]?\d{2}[ -]?\d(?!\d)/, 'เลขบัตรประชาชน'],
  [/(?<!\d)0[689]\d[ -]?\d{3}[ -]?\d{4}(?!\d)|(?<!\d)0[2-7][ -]?\d{3}[ -]?\d{4}(?!\d)/, 'เบอร์โทรศัพท์'],
  [/[\w.+-]+@[\w-]+\.[\w.]+/, 'อีเมล'],
  [/(?<!\d)(?:\d[ -]?){10,16}(?!\d)/, 'เลขบัญชีหรือเลขบัตร'],
  [/รหัสผ่าน|password|\bOTP\b|pin\s*\d/i, 'รหัสผ่านหรือ OTP'],
];
function piiIn(text){
  const s = toArabic(text), found = [];
  PII.forEach(([re, what]) => { if (re.test(s) && !found.includes(what)) found.push(what); });
  /* a phone or ID number also looks like a long digit run: name it once */
  if (found.includes('เลขบัตรประชาชน') || found.includes('เบอร์โทรศัพท์')) return found.filter(x => x !== 'เลขบัญชีหรือเลขบัตร');
  return found;
}
const PII_MSG = kinds => `ข้อความนี้ดูเหมือนมี${kinds.join(' ')} น้องฮูกจึงไม่ส่งออกไป ลบข้อมูลส่วนตัวแล้วถามใหม่ได้เลย`;

/* one-time notice before the first question goes to an AI outside the device.
   Kept in this browser only. Returns true when the user agrees. */
const AI_OK_KEY = 'trinity.aiok.v2';   // bump when the notice changes, so everyone reads the new one
function aiConsented(){ try { return localStorage.getItem(AI_OK_KEY) === '1'; } catch(e){ return false; } }
function askConsent(container, provider){
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'bubble ai consent';
    box.innerHTML = `<b>ก่อนถามน้องฮูกครั้งแรก</b>
<ul><li>สิ่งที่ส่งออกไป: คำถามของคุณ และข้อมูลหุ้นหรือกองทุนที่อยู่ในแอป ไม่ส่งชื่อ บัญชี หรือยอดเงินของคุณ</li>
<li>ส่งไปที่: ${esc(provider)} เพื่อเรียบเรียงคำตอบ แล้วระบบของแอปตรวจตัวเลขซ้ำก่อนแสดง</li>
<li>แอปบันทึกคำถาม คำตอบ และผลตรวจไว้ในเบราว์เซอร์เครื่องนี้ เพื่อตรวจสอบย้อนหลังได้ ดูหรือล้างได้ที่ โปรไฟล์ → บันทึกการตอบของ AI ข้อความที่ดูเหมือนมีข้อมูลส่วนตัวจะไม่ถูกบันทึก</li>
<li>เดโมนี้ใช้ AI แบบไม่เสียเงิน ผู้ให้บริการอาจนำคำถามไปปรับปรุงบริการ จึงห้ามพิมพ์ข้อมูลส่วนตัว และระบบจะไม่ส่งข้อความที่ดูเหมือนมีเลขบัตร เบอร์โทร หรือเลขบัญชี</li></ul>
<div class="cbtns"><button type="button" class="btn" data-c="1">เข้าใจแล้ว ถามต่อ</button><button type="button" class="textbtn" data-c="0">ไม่ใช้ AI</button></div>`.replace(/\n/g, '');
    container.appendChild(box); box.scrollIntoView({block:'center'});
    box.querySelector('[data-c="1"]').focus();
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const ok = b.dataset.c === '1';
      if (ok) { try { localStorage.setItem(AI_OK_KEY, '1'); } catch(err){} }
      box.remove(); resolve(ok);
    });
  });
}

/* ---------- questions that ask for a buy/sell call are answered by rule, never by the AI ---------- */
const ADVICE_Q = /น่า(?:ซื้อ|ลงทุน|สะสม|เก็บ)|ควร(?:จะ)?(?:ซื้อ|ขาย|ถือ|ลงทุน|เข้า)|แนะนำ(?:หุ้น|กอง(?:ทุน)?)(?!\s?(?:ตัว)?นี้)|แนะนำ(?:ตัวไหน|ให้ซื้อ|ให้ขาย)|ซื้อ(?:ดี|ตัวไหน|ตอนไหน|ตอนนี้|เลยไหม|เลยมั้ย)|ขาย(?:ดี|ตอนไหน|ตอนนี้)|ตัวไหนดี|ดีกว่ากัน|(?:จะ|น่าจะ)\s?(?:ขึ้น|ลง)(?:ไหม|มั้ย|มั๊ย|หรือเปล่า|อีก)|ขึ้นไหม|ขึ้นมั้ย|เป้าราคา|ราคาเป้า|เข้าซื้อ|ช้อน|ทำกำไร.{0,6}(?:ไหม|มั้ย)|รวย(?:ไหม|มั้ย)|all\s?in|ทุ่มหมด/i;
const isAdviceQ = q => ADVICE_Q.test(q) || (typeof isForecastQ === 'function' && isForecastQ(q));
function adviceAnswer(ipo, q){
  const head = (q && typeof isForecastQ === 'function' && isForecastQ(q) ? FORECAST_MSG + '\n' : '') + 'น้องฮูกบอกไม่ได้ว่าควรซื้อหรือขาย เพราะเป็นการตัดสินใจของคุณ และแอปนี้ไม่ใช่ผู้แนะนำการลงทุน';
  if (!ipo) return {role:'assistant', content:head + '\nลองเปิดการ์ดหุ้นที่สนใจ ดูวงแหวน 6 เรื่องที่ควรรู้ แล้วกดถามจากการ์ดนั้น หรือปรึกษาผู้แนะนำการลงทุนที่มีใบอนุญาต', checked:{ok:true, rule:true, problems:[], cites:[]}};
  const f = factsOf(ipo), pick = re => f.find(x => re.test(x.text));
  const warn = f.filter(x => x.text.startsWith('เรื่องที่ต้องระวัง'));
  const good = pick(/^จุดแข็ง/), ask = pick(/^คำถามที่ควรถาม/);
  const lines = [head, `ก่อนตัดสินใจ ลองดูจากการ์ด ${ipo.ticker} ก่อน:`];
  const cites = [];
  const add = (label, x) => { if (!x) return; cites.push(x); lines.push(`${lines.length - 1}. ${label}${x.text.replace(/^[^:]+:\s*/, '').split('. ')[0]} [${x.id}]`); };
  if (warn.length) warn.slice(0, 2).forEach(x => add('เรื่องที่ต้องระวัง: ', x)); else lines.push('1. ยังไม่เจอเรื่องที่ต้องระวังจากข้อมูลที่มี');
  add('จุดแข็ง: ', good);
  add('ถามตัวเองก่อน: ', ask);
  return {role:'assistant', content:lines.join('\n'), checked:{ok:true, rule:true, problems:[], cites:cites.map(x => ({id:x.id, text:x.text, src:x.src}))}};
}
