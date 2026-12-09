const SUGGEST = {
  cpall:['เซเว่นหาเงินจากไหนบ้าง','ปันผล 1.65 บาท ถือ 100 หุ้นได้เท่าไร','สรุปให้เพื่อนฟังใน 3 บรรทัด'],
  advanc:['ทำไมปันผลปีนี้สูงผิดปกติ','สรุปให้เพื่อนฟังใน 3 บรรทัด'],
  cbg:['ขายได้มากขึ้น ทำไมกำไรลด','ราคาเหวี่ยงแรงหมายความว่าอะไร','สรุปให้เพื่อนฟังใน 3 บรรทัด']
};
const SUGGEST_DEFAULT = ['บริษัทนี้หาเงินจากไหน','สรุปให้เพื่อนฟังใน 3 บรรทัด'];
const CANNED = {
  'เซเว่นหาเงินจากไหนบ้าง':'CPALL หาเงินจาก 3 ส่วน: ร้าน 7-Eleven ราว 15,900 สาขา ค้าส่งค้าปลีกผ่านแม็คโครและโลตัส (CPAXT ที่ถือ 60%) และธุรกิจอื่นในเครือ\nที่มา: ฐานเศรษฐกิจ, InnovestX',
  'ปันผล 1.65 บาท ถือ 100 หุ้นได้เท่าไร':'100 × 1.65 = 165 บาท ก่อนหักภาษี 10% เหลือ 148.50 บาท และต้องถือหุ้นก่อนวัน XD 30 เม.ย. 2569\nที่มา: Share2Trade',
  'ทำไมปันผลปีนี้สูงผิดปกติ':'ปันผลปี 2568 รวม 34.30 บาท มาจากปันผลปกติ 15.30 บาท บวกปันผลพิเศษ 19 บาท ส่วนพิเศษอาจไม่เกิดซ้ำทุกปี\nที่มา: กรุงเทพธุรกิจ',
  'ขายได้มากขึ้น ทำไมกำไรลด':'ยอดขายปี 2568 โต 5% แต่กำไรลด 18.4% เพราะไตรมาส 4 บันทึกขาดทุนจากด้อยค่าเงินลงทุนต่างประเทศ และยอดขายแบรนด์ตัวเองลดลง 3% จากส่งออกที่ลดลง\nที่มา: InnovestX, หุ้นวิชั่น',
  'ราคาเหวี่ยงแรงหมายความว่าอะไร':'ดูจากการเปรียบเทียบราคาสูงสุดกับต่ำสุดในรอบ 1 ปีล่าสุด ถ้าห่างกันมากแปลว่าราคาแกว่งแรง ในโหมดเดโมสาธารณะส่วนนี้แสดงเป็น ยังไม่มีข้อมูล เพราะใช้ราคาจำลอง',
  'สรุปให้เพื่อนฟังใน 3 บรรทัด':'1. ดูว่าบริษัททำอะไรและหาเงินจากไหน\n2. ดูวงแหวน 6 เรื่อง สีแดงและส้มคือเรื่องที่ต้องระวัง\n3. ถามคำถามท้ายการ์ดก่อนตัดสินใจ น้องฮูกไม่แนะนำซื้อหรือขาย'
};

function cannedFor(ipo, q){
  if (q === 'บริษัทนี้หาเงินจากไหน') return ipo.ticker + ' หาเงินจาก ' + ipo.how.length + ' ส่วน:\n' + ipo.how.map(([a, b], i) => (i + 1) + '. ' + a + ': ' + b).join('\n');
  if (q === 'สรุปให้เพื่อนฟังใน 3 บรรทัด') return '1. ' + ipo.what + '\n2. ' + ipo.summary + '\n3. ก่อนตัดสินใจ ลองถาม: ' + ipo.questions[0];
  return CANNED[q];
}
function ai(ipo){
  const log = chats[ipo.id] || [];
  return `
    <div class="aihead"><img src="${OWL}" alt="" width="34" height="34"><span>น้องฮูก (AI) ตอบจากข้อมูลในการ์ดนี้เท่านั้น บอกที่มาทุกครั้ง และไม่แนะนำให้ซื้อหรือขาย<br><small class="muted">คำถามจะส่งไปให้บริการ AI ภายนอก อย่าพิมพ์ข้อมูลส่วนตัว</small></span></div>
    <div class="chat" id="chatlog">${log.map(bubbleHTML).join('')}</div>
    <div class="suggest">${(SUGGEST[ipo.id] || SUGGEST_DEFAULT).map(q => `<button type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    ${typeof icLine === 'function' ? icLine() : ''}
    <form class="composer" id="askform"><input id="askinput" aria-label="พิมพ์คำถาม" placeholder="ถามเรื่อง ${esc(ipo.brand)} ได้เลย" autocomplete="off"><button class="btn" type="submit" aria-label="ส่งคำถาม"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5V3.5M4 8.5l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
    <div class="offline" id="aistatus"></div>`;
}

/* ================= AI =================
   GitHub Pages calls AI_ENDPOINT: the team's Cloudflare Worker (worker/worker.js), which holds the Gemini key.
   Never put an API key in this file: the repo is public. */
const AI_ENDPOINT = 'https://trinity-ai.txrxpxn190.workers.dev'; // Cloudflare Worker ของทีม (worker/worker.js) ไม่มี API key อยู่ในหน้าเว็บ
function workerSampler(endpoint){
  const call = async (input, opts = {}) => {
    let messages = typeof input === 'string' ? [{role:'user', content:input}] : input.slice();
    /* the chats put their instructions in front of the first question ("...คำถามแรก: q").
       Send them to Gemini as the system instruction instead, so the model doesn't read them back as part of the chat. */
    let system = '';
    const MARK = '\n\nคำถามแรก: ';
    if (messages.length && messages[0].role === 'user' && messages[0].content.includes(MARK)){
      const i = messages[0].content.lastIndexOf(MARK);
      system = messages[0].content.slice(0, i);
      messages[0] = {role:'user', content:messages[0].content.slice(i + MARK.length)};
    }
    /* give up after 30 s so the chat falls back to the app's own answers instead of waiting forever */
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 30000);
    if (opts.signal) opts.signal.addEventListener('abort', () => ac.abort());
    let res;
    try { res = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({system, messages, json:!!opts.json}), signal:ac.signal}); }
    catch(e){ throw {code: ac.signal.aborted ? 'timeout' : 'error', message:String(e)}; }
    finally { clearTimeout(timer); }
    if (res.status === 429) throw {code:'rate_limited', message:'rate limited'};
    if (!res.ok) throw {code:'error', message:'HTTP ' + res.status};
    const data = await res.json();
    const text = data.text || '';
    if (opts.onText) opts.onText({text, delta:text});
    return {text, truncated:false, model:data.model || ''};
  };
  const fn = (input, opts) => call(input, opts);
  fn.json = async (input, opts = {}) => {
    const r = await call(input, {...opts, json:true});
    const t = r.text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    return JSON.parse(t);
  };
  fn.provider = 'Google Gemini ผ่านเซิร์ฟเวอร์ของทีม Trinity 2.0';
  return fn;
}
/* Free AI with no key and no sign-up: Pollinations.ai (OpenAI-compatible endpoint).
   Used when the page is not on claude.ai and no AI_ENDPOINT is set. The free tier is rate limited,
   so calls are spaced out and a 429 shows a "wait a moment" message. Only the card data and the
   user's question are sent: the AI tab tells users not to type personal information. */
const FREE_AI = 'https://text.pollinations.ai/openai';
/* Off by default (PDPA): questions would go to a free third-party AI the team does not control.
   With no AI_ENDPOINT the app answers from its own data only. Turn on only for a quick private test. */
const ALLOW_FREE_AI = false;
function freeSampler(){
  let last = 0;
  const call = async (input, opts = {}) => {
    const messages = typeof input === 'string' ? [{role:'user', content:input}] : input;
    const wait = Math.max(0, last + 5000 - Date.now());
    if (wait) await new Promise(r => setTimeout(r, wait));
    last = Date.now();
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 45000);
    let res;
    try {
      res = await fetch(FREE_AI, {method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model:'openai', messages}), signal:ac.signal});
    } catch(e){ throw {code:'error', message:String(e)}; }
    finally { clearTimeout(timer); }
    if (res.status === 429) throw {code:'rate_limited', message:'rate limited'};
    if (!res.ok) throw {code:'error', message:'HTTP ' + res.status};
    const data = await res.json();
    const text = String((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '').trim();
    if (!text) throw {code:'error', message:'empty reply'};
    if (opts.onText) opts.onText({text, delta:text});
    return {text, truncated:false};
  };
  const fn = (input, opts) => call(input, opts);
  fn.json = async (input, opts = {}) => {
    const r = await call(input, {...opts, json:true});
    const m = r.text.replace(/```(?:json)?/gi, '').match(/\{[\s\S]*\}/);
    return JSON.parse(m ? m[0] : r.text);
  };
  fn.provider = 'Pollinations.ai';
  return fn;
}
let samplerP = null;
function getSampler(){
  if (!samplerP){
    const viaClaude = (window.claude && claude.use) ? claude.use('sample').catch(() => null) : Promise.resolve(null);
    samplerP = viaClaude.then(s => s || (AI_ENDPOINT ? workerSampler(AI_ENDPOINT) : ALLOW_FREE_AI ? freeSampler() : null));
  }
  return samplerP;
}
function context(ipo){
  return JSON.stringify({
    ชื่อ:ipo.name, แบรนด์:ipo.brand, ตัวย่อ:ipo.ticker, ตลาด:ipo.market, ธุรกิจ:ipo.what,
    หาเงินจาก:ipo.how.map(([a, b]) => a + ': ' + b),
    ตัวเลขหลัก:ipo.kv.map(([l, v, u]) => l + ' ' + v + ' ' + u),
    สรุป:ipo.summary,
    การตรวจ6เรื่อง:CHECKS.map(k => ({เรื่อง:k.label, ผล:{crit:'พบ รุนแรง', warn:'พบ', ok:'ไม่พบ', na:'ไม่มีข้อมูล'}[ipo.checks[k.key]]})),
    เรื่องที่ต้องระวัง:ipo.signals.map(s => ({หัวข้อ:s.title, รายละเอียด:s.text, ที่มา:s.src})),
    จุดแข็ง:ipo.strengths, คำถามก่อนตัดสินใจ:ipo.questions,
    ตัวเลขงบ:ipo.fin.metrics, ที่มาของตัวเลขงบ:ipo.fin.src, ผลตรวจข่าว:CLAIMS.filter(c => c.stock === ipo.id).map(c => ({ข่าว:c.text, ผล:scoreClaim(c).verdict, ที่มา:c.agree.map(id => SRC[id].outlet)}))
  });
}
async function ask(ipo, q){
  const log = chats[ipo.id] = chats[ipo.id] || [];
  const pii = piiIn(q);
  if (pii.length){
    const st = document.getElementById('aistatus'); if (st) st.textContent = PII_MSG(pii);
    const inp = document.getElementById('askinput'); if (inp) inp.focus();
    auditLog({kind:'pii', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q:'[ไม่บันทึกข้อความ เพราะดูเหมือนมี' + pii.join(' ') + ']'});
    return;
  }
  /* buy/sell questions never reach the AI: the app answers them by rule */
  if (isAdviceQ(q)){ const m = adviceAnswer(ipo, q); log.push({role:'user', content:q}, m); rerender(); scrollBottom(); auditLog({kind:'rule', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q, a:m.content, cites:m.checked.cites}); return; }
  const pre = await getSampler();
  if (pre && pre.provider && !aiConsented() && !(await askConsent(document.getElementById('chatlog'), pre.provider))){
    const st = document.getElementById('aistatus'); if (st) st.textContent = 'ไม่ได้ส่งคำถามไปที่ AI กดคำถามแนะนำเพื่อดูคำตอบจากข้อมูลในการ์ดได้';
    const a = cannedFor(ipo, q); if (a){ log.push({role:'user', content:q}, {role:'assistant', content:a}); rerender(); }
    auditLog({kind:'declined', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q, a:a || ''});
    return;
  }
  log.push({role:'user', content:q});
  rerender();
  const chatEl = document.getElementById('chatlog');
  const bubble = document.createElement('div'); bubble.className = 'bubble ai'; bubble.textContent = 'น้องฮูกกำลังอ่านการ์ด...';
  chatEl.appendChild(bubble); scrollBottom();
  const status = document.getElementById('aistatus');
  const sample = await getSampler();
  if (!sample){
    const a = cannedFor(ipo, q) || 'โหมดออฟไลน์ตอบได้เฉพาะคำถามแนะนำด้านบน เชื่อม AI ผ่าน AI_ENDPOINT หรือเปิดหน้านี้ใน claude.ai เพื่อถามคำถามอื่น';
    bubble.textContent = a; log.push({role:'assistant', content:a});
    status.textContent = 'คำตอบตัวอย่าง (โหมดออฟไลน์)'; auditLog({kind:'offline', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q, a}); return;
  }
  const facts = factsOf(ipo);
  const sys = 'คุณคือผู้ช่วยในแอป Trinity 2.0 ' + t('ai.replyLang') + ' สั้น ไม่เกิน 5 บรรทัด ใช้เฉพาะรายการข้อเท็จจริงด้านล่าง ห้ามเดาหรือใช้ความรู้ภายนอก ห้ามทักทายหรือแนะนำตัว ตอบคำถามเลย ถ้าถามกว้างๆ เช่น เป็นไง หรือ แนะนำหุ้นตัวนี้ หรือ เล่าให้ฟังหน่อย ให้สรุป 2 ถึง 3 ประโยคจากข้อเท็จจริงสำคัญ ได้แก่ ธุรกิจ ยอดขายหรือกำไร และเรื่องที่ต้องระวัง ถ้าไม่มีข้อเท็จจริงข้อไหนตอบคำถามได้ ให้ตอบด้วยประโยคนี้ประโยคเดียว: ' + NOFACT_CARD + ' ห้ามแนะนำให้ซื้อหรือขาย ห้ามทำนายราคาหรือผลตอบแทนในอนาคต ถ้าถูกถามว่าราคาจะขึ้นหรือลง หรือจะได้ผลตอบแทนเท่าไร ให้ตอบว่าไม่มีใครรู้อนาคต แล้วชี้ไปที่การ์ดสถานการณ์จำลองและกราฟราคาย้อนหลังในแอป หมายเหตุ: ราคาบนเว็บสาธารณะเป็นข้อมูลจำลองสำหรับเดโม (P/E จำลองไม่ผูกกับกำไรจริง) ห้ามอ้างราคาจำลองเป็นราคาตลาดจริง ' + CITE_RULE + ' ไม่ต้องเขียนบรรทัดที่มาเอง ห้ามใช้ markdown\n\nข้อเท็จจริงของการ์ด:\n' + factsText(facts);
  const msgs = [{role:'user', content:sys + '\n\nคำถามแรก: ' + log[0].content}];
  for (let i = 1; i < log.length; i++) msgs.push({role:log[i].role, content:log[i].content});
  try {
    /* the answer is not shown while it arrives: the Logic Layer checks it first */
    const res = await sample(msgs, {cache:false, modelTier:'quick'});
    bubble.textContent = 'น้องฮูกกำลังตรวจตัวเลขกับการ์ด...';
    const v = verifyAnswer(res.text, {data:factsText(facts), question:q, facts, needCite:true});
    const m = checkedMessage(res.text, v); log.push(m);
    bubble.outerHTML = bubbleHTML(m); scrollBottom();
    auditLog({kind:v.ok ? 'ai' : 'blocked', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q, a:res.text, problems:v.problems, cites:v.cited, model:res.model || sample.provider || '', prompt:sys});
    status.textContent = (v.ok ? '' : 'คำตอบถูกระบบตรวจปัดตก ') + (sample.provider ? 'AI จาก ' + sample.provider + ' อย่าพิมพ์ข้อมูลส่วนตัว' : '');
  } catch(e){
    const a = cannedFor(ipo, q);
    if (a){ bubble.textContent = a; log.push({role:'assistant', content:a}); }
    else { bubble.textContent = 'ตอนนี้ AI ตอบไม่ได้ ลองกดคำถามแนะนำด้านบน'; log.pop(); }
    auditLog({kind:'error', where:'การ์ด ' + ipo.ticker + ' · ถาม AI', q, a:a || '', problems:[(e && (e.code || e.message)) || 'error']});
    status.textContent = e && e.code === 'rate_limited' ? 'AI ฟรีจำกัดจำนวนครั้ง รอราว 15 วินาทีแล้วลองใหม่' : e && e.code === 'not_granted' ? 'ยังไม่ได้อนุญาตให้หน้านี้ใช้ AI จึงแสดงคำตอบตัวอย่าง' : 'แสดงคำตอบตัวอย่างแทน';
  }
}
async function checkPasted(){
  const text = document.getElementById('pasted').value.trim();
  const out = document.getElementById('newsresult'), st = document.getElementById('newsstatus');
  if (!text){ out.textContent = 'วางข้อความข่าวก่อน แล้วกดตรวจอีกครั้ง'; return; }
  const pii = piiIn(text); if (pii.length){ out.textContent = PII_MSG(pii); auditLog({kind:'pii', where:'การ์ด ' + IPOS[state.ipo].ticker + ' · ตรวจข่าว', q:'[ไม่บันทึกข้อความ เพราะดูเหมือนมี' + pii.join(' ') + ']'}); return; }
  const btn = document.getElementById('checknews'); btn.disabled = true; st.textContent = 'กำลังเทียบกับข่าวที่รวบรวมไว้...';
  const mine = CLAIMS.filter(c => c.stock === state.ipo);
  const claims = mine.map(c => ({id:c.id, ข้อความ:c.text, ผลตรวจ:scoreClaim(c).verdict, หมายเหตุ:c.why || ''}));
  const sample = await getSampler();
  const fallback = () => {
    const t = text.toLowerCase();
    const hit = /ปันผล/.test(t) ? mine.find(c => c.text.includes('ปันผล')) : /กำไร/.test(t) ? mine.find(c => c.text.includes('กำไร')) : /ยอดขาย|รายได้/.test(t) ? mine.find(c => c.text.includes('ยอดขาย') || c.text.includes('รายได้')) : null;
    out.innerHTML = hit ? `เรื่องที่ใกล้เคียง: <b>${esc(hit.text)}</b> ผลตรวจ <span class="chip ${scoreClaim(hit).cls}">${scoreClaim(hit).verdict}</span>` : 'ไม่พบข่าวเรื่องนี้ในแหล่งที่รวบรวมไว้ ยังยืนยันไม่ได้';
    st.textContent = 'ตรวจแบบคำค้น (โหมดออฟไลน์)';
  };
  if (!sample){ fallback(); btn.disabled = false; return; }
  if (sample.provider && !aiConsented() && !(await askConsent(out, sample.provider))){ fallback(); btn.disabled = false; return; }
  try {
    const v = await sample.json(`เทียบข้อความข่าวที่ผู้ใช้วางมา กับรายการข่าวที่ตรวจแล้วของหุ้น ${IPOS[state.ipo].ticker} ตอบเป็น JSON เท่านั้นในรูปแบบ {"claimId": "id หรือ null", "match": "ตรงกัน|ขัดกัน|ไม่พบ", "reason": "เหตุผลภาษาไทยไม่เกิน 2 ประโยค"} ถ้าข้อความอ้างตัวเลขที่ไม่มีในรายการ ให้ match เป็น "ไม่พบ" และบอกว่ายังยืนยันไม่ได้\n\nรายการข่าวที่ตรวจแล้ว: ` + JSON.stringify(claims) + '\n\nข้อความที่ผู้ใช้วาง: ' + text, {modelTier:'quick', cache:false});
    const c = CLAIMS.find(x => x.id === v.claimId);
    const cls = v.match === 'ตรงกัน' ? 'c-good' : v.match === 'ขัดกัน' ? 'c-crit' : 'c-warn';
    out.innerHTML = `<span class="chip ${cls}">${esc(v.match || 'ไม่พบ')}</span> ${c ? 'เทียบกับ: <b>' + esc(c.text) + '</b> ' : ''}<div style="margin-top:4px">${esc(v.reason || '')}</div>`;
    st.textContent = '';
    auditLog({kind:'ai', where:'การ์ด ' + IPOS[state.ipo].ticker + ' · ตรวจข่าว', q:text.slice(0, 300), a:(v.match || 'ไม่พบ') + (c ? ' · เทียบกับ: ' + c.text : '') + (v.reason ? ' · ' + v.reason : ''), model:sample.provider || ''});
  } catch(e){ fallback(); auditLog({kind:'error', where:'การ์ด ' + IPOS[state.ipo].ticker + ' · ตรวจข่าว', q:text.slice(0, 300), problems:[(e && (e.code || e.message)) || 'error']}); }
  btn.disabled = false;
}

