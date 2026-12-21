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
  const pi = typeof peInfo === 'function' ? peInfo(ipo) : null;
  if (pi){
    add(`P/E ของ ${ipo.ticker} ราว ${pi.pe.toFixed(1)} เท่า คิดจากราคาปิด ${pi.price} บาท หารกำไรต่อหุ้น 4 ไตรมาสล่าสุด ${pi.eps} บาท (ถึง ${pi.to}) แปลว่าราคาหุ้นเท่ากับกำไรราว ${Math.round(pi.pe)} ปี`, 'ราคาปิดจริงและกำไรต่อหุ้นจาก Yahoo Finance คำนวณโดย Trinity 2.0');
    if (pi.avg) add(`P/E เฉลี่ยของหุ้นกลุ่มเดียวกันในแอป (${pi.peers.join(', ')}) ราว ${pi.avg.toFixed(1)} เท่า ดังนั้น P/E ของ ${ipo.ticker} ${pi.pe > pi.avg * 1.15 ? 'สูงกว่าค่าเฉลี่ยกลุ่ม (แพงกว่า)' : pi.pe < pi.avg * 0.85 ? 'ต่ำกว่าค่าเฉลี่ยกลุ่ม (ถูกกว่า)' : 'ใกล้ค่าเฉลี่ยกลุ่ม'} ทั้งนี้ P/E ต่ำไม่ได้แปลว่าน่าซื้อเสมอ ต้องดูว่ากำไรจะโตหรือลด`, 'คำนวณโดย Trinity 2.0 จากราคาปิดจริงและกำไรต่อหุ้น');
  }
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
  [/ควร(?:จะ)?(?:ซื้อ|ขาย|ถือ|เข้าซื้อ|ลงทุน)(?!หรือ)/, 'call'],
  [/น่า(?:ซื้อ|ลงทุน|เข้าซื้อ|สะสม)(?!หรือ)/, 'worth'],
  [/(?:ซื้อ|ขาย)(?:เลย|ทันที|ตอนนี้เลย)/, 'now'],
  [/ราคา[^\s.。]{0,15}(?:จะ|น่าจะ|คาดว่าจะ)\s?(?:ขึ้น|ลง|แตะ|ไปถึง|พุ่ง|ร่วง)/, 'price'],
  [/เป้า(?:หมาย)?ราคา|ราคาเป้าหมาย/, 'target'],
  [/(?:การันตี|รับประกัน)(?:กำไร|ผลตอบแทน)|(?:กำไร|ผลตอบแทน)[^\n。]{0,20}แน่นอน|ไม่มีทางขาดทุน/, 'guar'],
  /* English answers: only the plain call, and not "whether you should buy or sell" */
  [/\byou should (?:buy|sell)\b(?! or\b)/i, 'call'],
];
const ECHO = ['คุณคือผู้ช่วย', 'คุณคือน้องฮูก', 'ห้ามทักทาย', 'เฉพาะเมื่อ', 'ข้อเท็จจริงข้อไหน', 'รหัสข้อเท็จจริง', 'ประโยคนี้ประโยคเดียว', 'ห้ามใช้ตัวเลขที่ไม่มี'];
function verifyAnswer(answer, {data, question, facts, needCite}){
  const problems = [], ids = new Map((facts || []).map(f => [f.id, f])), cited = [];
  /* 2. citations */
  answer.replace(CITE_RE, (m, list) => { list.split(/[,，]/).map(s => s.trim()).forEach(id => { if (!ids.has(id)) problems.push(t('vf.p.badCite', {id})); else if (!cited.includes(id)) cited.push(id); }); return m; });
  /* 1. numbers, with citation tags taken out first */
  const plain = answer.replace(CITE_RE, ' ');
  const ok = allowedNumbers(String(data).replace(/F\d+/g, ' '), question), bad = [];
  numbersIn(plain).forEach(({raw, n}) => { if (!ok.has(n) && !bad.includes(raw)) bad.push(raw); });
  if (bad.length) problems.push(t('vf.p.badNum', {nums:bad.slice(0, 3).join(', ')}));
  if (needCite && !cited.length && numbersIn(plain).some(({n}) => n > 10)) problems.push(t('vf.p.noCite'));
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
      if (miss.length) problems.push(t('vf.p.citeMiss', {nums:miss.slice(0, 2).join(', '), tags:tags.map(id => '[' + id + ']').join('')}));
    }
  }
  /* 4. the AI read its own instructions back, or tagged facts it never used */
  if (ECHO.some(s => answer.includes(s))) problems.push(t('vf.p.echo'));
  if (cited.length > 6) problems.push(t('vf.p.tooMany', {n:cited.length}));
  /* 3. advice */
  ADVICE.forEach(([re, what]) => { if (re.test(answer) && !re.test(data)) problems.push(t('vf.p.advice', {what:t('vf.adv.' + what)})); });
  return {ok: !problems.length, problems, cited: cited.map(id => ids.get(id))};
}

/* ---------- showing the result ---------- */
const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STOP_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 4.6v4.2M8 11.2v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* a stored assistant message: {role, content, checked:{ok, problems, cites:[{text, src}]}} */
function checkedMessage(text, v){
  return v.ok
    ? {role:'assistant', content:text, checked:{ok:true, problems:[], cites:v.cited.map(f => ({id:f.id, text:f.text, src:f.src}))}}
    : {role:'assistant', content:t('vf.hidden'), checked:{ok:false, problems:v.problems, cites:[]}};
}
/* answer text without [F#] tags and the spaces they leave ("15.3 เท่า [F3]." -> "15.3 เท่า.") */
function stripCites(text){
  return String(text || '').replace(CITE_RE, '').replace(/[ \t]+([.,;:!?)\]]|\n|$)/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
function bubbleHTML(m){
  if (m.role === 'user') return `<div class="bubble me">${esc(m.content)}</div>`;
  const c = m.checked;
  if (!c) return `<div class="bubble ai">${esc(stripCites(m.content))}</div>`;
  if (!c.ok) return `<div class="bubble ai blocked"><b>${t('vf.blockedT')}</b><span class="vline">${t('vf.blockedTry')}</span><span class="vchk bad">${STOP_SVG}${t('vf.found')} ${esc(c.problems.join(' · '))}</span></div>`;
  /* the [F#] tags are for the number check only; the reader sees plain text, and the facts used are listed under "ที่มา" */
  const body = esc(stripCites(m.content));
  const src = c.cites.length ? `<details class="vsrc"><summary>${t('vf.srcN', {n:c.cites.length})}</summary><ul>${c.cites.map(x => `<li>${esc(x.text)}<span>${esc(x.src)}</span></li>`).join('')}</ul></details>` : '';
  const hasNum = numbersIn(m.content.replace(CITE_RE, ' ')).some(({n}) => n > 10);
  const badge = c.rule ? t('vf.bRule') : hasNum ? t('vf.bNum') : t('vf.bNoAdv');
  return `<div class="bubble ai">${body}<span class="vchk ok">${CHECK_SVG}${badge}</span>${src}</div>`;
}

/* ---------- PDPA guard on what leaves the device ----------
   Rules only. A question that looks like it holds personal data is never sent to the AI. */
const PII = [
  [/(?<!\d)\d[ -]?\d{4}[ -]?\d{5}[ -]?\d{2}[ -]?\d(?!\d)/, 'id'],
  [/(?<!\d)0[689]\d[ -]?\d{3}[ -]?\d{4}(?!\d)|(?<!\d)0[2-7][ -]?\d{3}[ -]?\d{4}(?!\d)/, 'phone'],
  [/[\w.+-]+@[\w-]+\.[\w.]+/, 'email'],
  [/(?<!\d)(?:\d[ -]?){10,16}(?!\d)/, 'acct'],
  [/รหัสผ่าน|password|\bOTP\b|pin\s*\d/i, 'pw'],
];
/* returns what was found, as words in the chosen language (vf.pii.*) */
function piiIn(text){
  const s = toArabic(text);
  let found = [];
  PII.forEach(([re, what]) => { if (re.test(s) && !found.includes(what)) found.push(what); });
  /* a phone or ID number also looks like a long digit run: name it once */
  if (found.includes('id') || found.includes('phone')) found = found.filter(x => x !== 'acct');
  return found.map(k => t('vf.pii.' + k));
}
const piiJoin = kinds => kinds.join(typeof LANG !== 'undefined' && LANG === 'en' ? ', ' : ' ');
const PII_MSG = kinds => t('vf.piiMsg', {kinds:piiJoin(kinds)});
/* what the audit log keeps instead of a question that looked like it held personal data */
const PII_LOGQ = kinds => t('vf.piiLog', {kinds:piiJoin(kinds)});

/* one-time notice before the first question goes to an AI outside the device.
   Kept in this browser only. Returns true when the user agrees. */
const AI_OK_KEY = 'trinity.aiok.v2';   // bump when the notice changes, so everyone reads the new one
function aiConsented(){ try { return localStorage.getItem(AI_OK_KEY) === '1'; } catch(e){ return false; } }
function askConsent(container, provider){
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'bubble ai consent';
    box.innerHTML = `<b>${t('vf.cTitle')}</b>
<ul><li>${t('vf.c1')}</li>
<li>${t('vf.c2', {provider:esc(provider)})}</li>
<li>${t('vf.c3')}</li>
<li>${t('vf.c4')}</li></ul>
<div class="cbtns"><button type="button" class="btn" data-c="1">${t('vf.cOk')}</button><button type="button" class="textbtn" data-c="0">${t('vf.cNo')}</button></div>`.replace(/\n/g, '');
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
/* the same kinds of question asked in English */
const ADVICE_Q_EN = /\bshould i (?:buy|sell|hold|invest)|\bworth (?:buying|investing)|\bgood (?:time )?to (?:buy|sell)|\bbuy or sell\b|\bwhich (?:stock|fund|one) (?:should|to buy|is better)|\bwill (?:it|the price|the stock|[a-z]{2,8}) (?:go up|go down|rise|fall|drop)\b|\b(?:price target|target price)\b|\ball[ -]?in\b/i;
const isAdviceQ = q => ADVICE_Q.test(q) || ADVICE_Q_EN.test(q) || (typeof isForecastQ === 'function' && isForecastQ(q));
function adviceAnswer(ipo, q){
  const head = (q && typeof isForecastQ === 'function' && isForecastQ(q) ? forecastMsg() + '\n' : '') + t('ai.noAdvice');
  if (!ipo) return {role:'assistant', content:head + '\n' + t('vf.openCard'), checked:{ok:true, rule:true, problems:[], cites:[]}};
  const f = factsOf(ipo), pick = re => f.find(x => re.test(x.text));
  const warn = f.filter(x => x.text.startsWith('เรื่องที่ต้องระวัง'));
  const good = pick(/^จุดแข็ง/), ask = pick(/^คำถามที่ควรถาม/);
  const lines = [head, t('vf.beforeCard', {tk:ipo.ticker})];
  const cites = [];
  const add = (label, x) => { if (!x) return; cites.push(x); lines.push(`${lines.length - 1}. ${label}${x.text.replace(/^[^:]+:\s*/, '').split('. ')[0]} [${x.id}]`); };
  if (warn.length) warn.slice(0, 2).forEach(x => add(t('vf.lWarn') + ' ', x)); else lines.push('1. ' + t('vf.noWarn'));
  add(t('vf.lGood') + ' ', good);
  add(t('vf.lAsk') + ' ', ask);
  return {role:'assistant', content:lines.join('\n'), checked:{ok:true, rule:true, problems:[], cites:cites.map(x => ({id:x.id, text:x.text, src:x.src}))}};
}
