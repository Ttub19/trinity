/* suggested questions: ids, shown as t('ax.q.' + id) so the buttons follow the language */
const SUGGEST = {
  cpall:['cpall', 'div100', 'pe', 'sum3'],
  advanc:['advDiv', 'pe', 'sum3'],
  cbg:['cbgProfit', 'swing', 'pe', 'sum3']
};
const SUGGEST_DEFAULT = ['how', 'pe', 'sum3'];
/* fixed offline answers: t('ax.a.' + id) */
const CANNED = ['cpall', 'div100', 'advDiv', 'cbgProfit', 'swing'];
const SUGGEST_IDS = ['cpall', 'div100', 'advDiv', 'cbgProfit', 'swing', 'sum3', 'how', 'pe'];
/* a typed or tapped question in either language -> its suggestion id */
const suggestId = q => SUGGEST_IDS.find(id => q === I18N.th['ax.q.' + id] || q === t('ax.q.' + id));

function cannedFor(ipo, q){
  const id = suggestId(q);
  if (id === 'how') return t('ax.how', {tk:ipo.ticker, n:ipo.how.length}) + '\n' + ipo.how.map(([a, b], i) => (i + 1) + '. ' + a + ': ' + b).join('\n');
  if (id === 'pe'){
    const p = typeof peInfo === 'function' ? peInfo(ipo) : null;
    if (!p) return t('ax.peNone');
    return t('ax.peAns', {tk:ipo.ticker, n:nf(p.pe, 1), y:Math.round(p.pe), p:nf(p.price), e:nf(p.eps)})
      + (p.avg ? ' ' + t('ax.pePeer', {n:nf(p.avg, 1), list:p.peers.join(', ')}) + ' ' + t(p.pe > p.avg * 1.15 ? 'ip.peHi' : p.pe < p.avg * 0.85 ? 'ip.peLo' : 'ip.peMid') : '')
      + ' ' + t('ax.peEnd');
  }
  if (id === 'sum3') return '1. ' + ipo.what + '\n2. ' + ipo.summary + '\n3. ' + t('ax.askFirst') + ipo.questions[0];
  return CANNED.includes(id) ? t('ax.a.' + id) : undefined;
}
function ai(ipo){
  const log = chats[ipo.id] || [];
  return `
    <div class="aihead"><img src="${OWL}" alt="${t('ux.owlAlt')}" width="34" height="34"><span>${t('ax.head')}<br><small class="muted">${t('ax.headNote')}</small></span></div>
    <div class="chat" id="chatlog">${log.map(bubbleHTML).join('')}</div>
    <div class="suggest">${(SUGGEST[ipo.id] || SUGGEST_DEFAULT).map(id => t('ax.q.' + id)).map(q => `<button type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    ${typeof icLine === 'function' ? icLine() : ''}
    <form class="composer" id="askform"><input id="askinput" aria-label="${t('ax.inputAria')}" placeholder="${t('ax.ph', {brand:esc(ipo.brand)})}" autocomplete="off"><button class="btn" type="submit" aria-label="${t('ax.send')}"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14.5V3.5M4 8.5l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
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
  Object.defineProperty(fn, 'provider', {get:() => t('ax.provider'), enumerable:true});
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
    auditLog({kind:'pii', where:t('ax.where', {tk:ipo.ticker}), q:PII_LOGQ(pii)});
    return;
  }
  /* buy/sell questions never reach the AI: the app answers them by rule */
  if (isAdviceQ(q)){ const m = adviceAnswer(ipo, q); log.push({role:'user', content:q}, m); rerender(); scrollBottom(); auditLog({kind:'rule', where:t('ax.where', {tk:ipo.ticker}), q, a:m.content, cites:m.checked.cites}); return; }
  const pre = await getSampler();
  if (pre && pre.provider && !aiConsented() && !(await askConsent(document.getElementById('chatlog'), pre.provider))){
    const st = document.getElementById('aistatus'); if (st) st.textContent = t('ax.declined');
    const a = cannedFor(ipo, q); if (a){ log.push({role:'user', content:q}, {role:'assistant', content:a}); rerender(); }
    auditLog({kind:'declined', where:t('ax.where', {tk:ipo.ticker}), q, a:a || ''});
    return;
  }
  log.push({role:'user', content:q});
  rerender();
  const chatEl = document.getElementById('chatlog');
  const bubble = document.createElement('div'); bubble.className = 'bubble ai'; bubble.textContent = t('ax.reading');
  chatEl.appendChild(bubble); scrollBottom();
  const status = document.getElementById('aistatus');
  const sample = await getSampler();
  if (!sample){
    const a = cannedFor(ipo, q) || t('ax.offlineAns');
    bubble.textContent = a; log.push({role:'assistant', content:a});
    status.textContent = t('ax.offlineSt'); auditLog({kind:'offline', where:t('ax.where', {tk:ipo.ticker}), q, a}); return;
  }
  const facts = factsOf(ipo);
  const sys = 'คุณคือผู้ช่วยในแอป Trinity 2.0 ' + t('ai.replyLang') + ' สั้น ไม่เกิน 5 บรรทัด ใช้เฉพาะรายการข้อเท็จจริงด้านล่าง ห้ามเดาหรือใช้ความรู้ภายนอก ห้ามทักทายหรือแนะนำตัว ตอบคำถามเลย ถ้าถามกว้างๆ เช่น เป็นไง หรือ แนะนำหุ้นตัวนี้ หรือ เล่าให้ฟังหน่อย ให้สรุป 2 ถึง 3 ประโยคจากข้อเท็จจริงสำคัญ ได้แก่ ธุรกิจ ยอดขายหรือกำไร และเรื่องที่ต้องระวัง ถ้าไม่มีข้อเท็จจริงข้อไหนตอบคำถามได้ ให้ตอบด้วยประโยคนี้ประโยคเดียว: ' + NOFACT_CARD + ' ห้ามแนะนำให้ซื้อหรือขาย ห้ามทำนายราคาหรือผลตอบแทนในอนาคต ถ้าถูกถามว่าราคาจะขึ้นหรือลง หรือจะได้ผลตอบแทนเท่าไร ให้ตอบว่าไม่มีใครรู้อนาคต แล้วชี้ไปที่การ์ดสถานการณ์จำลองและกราฟราคาย้อนหลังในแอป หมายเหตุ: ราคาบนเว็บสาธารณะเป็นข้อมูลจำลองสำหรับเดโม (P/E จำลองไม่ผูกกับกำไรจริง) ห้ามอ้างราคาจำลองเป็นราคาตลาดจริง ' + CITE_RULE + ' ไม่ต้องเขียนบรรทัดที่มาเอง ห้ามใช้ markdown\n\nข้อเท็จจริงของการ์ด:\n' + factsText(facts);
  const msgs = [{role:'user', content:sys + '\n\nคำถามแรก: ' + log[0].content}];
  for (let i = 1; i < log.length; i++) msgs.push({role:log[i].role, content:log[i].content});
  try {
    /* the answer is not shown while it arrives: the Logic Layer checks it first */
    const res = await sample(msgs, {cache:false, modelTier:'quick'});
    bubble.textContent = t('ax.checking');
    const v = verifyAnswer(res.text, {data:factsText(facts), question:q, facts, needCite:true});
    const m = checkedMessage(res.text, v); log.push(m);
    bubble.outerHTML = bubbleHTML(m); scrollBottom();
    auditLog({kind:v.ok ? 'ai' : 'blocked', where:t('ax.where', {tk:ipo.ticker}), q, a:res.text, problems:v.problems, cites:v.cited, model:res.model || sample.provider || '', prompt:sys});
    status.textContent = (v.ok ? '' : t('ax.blocked')) + (sample.provider ? t('ax.from', {p:sample.provider}) : '');
  } catch(e){
    const a = cannedFor(ipo, q);
    if (a){ bubble.textContent = a; log.push({role:'assistant', content:a}); }
    else { bubble.textContent = t('ax.fail'); log.pop(); }
    auditLog({kind:'error', where:t('ax.where', {tk:ipo.ticker}), q, a:a || '', problems:[(e && (e.code || e.message)) || 'error']});
    status.textContent = e && e.code === 'rate_limited' ? t('ax.rate') : e && e.code === 'not_granted' ? t('ax.notGranted') : t('ax.sample');
  }
}
/* the AI answers the news check with these Thai words; show them in the chosen language */
const MATCH_KEY = {'ตรงกัน':'ax.m.match', 'ขัดกัน':'ax.m.conflict', 'ไม่พบ':'ax.m.none'};
const matchLabel = m => MATCH_KEY[m] ? t(MATCH_KEY[m]) : m || t('ax.m.none');
async function checkPasted(){
  const text = document.getElementById('pasted').value.trim();
  const out = document.getElementById('newsresult'), st = document.getElementById('newsstatus');
  if (!text){ out.textContent = t('ax.pasteFirst'); return; }
  const pii = piiIn(text); if (pii.length){ out.textContent = PII_MSG(pii); auditLog({kind:'pii', where:t('ax.whereNews', {tk:IPOS[state.ipo].ticker}), q:PII_LOGQ(pii)}); return; }
  const btn = document.getElementById('checknews'); btn.disabled = true; st.textContent = t('ax.comparing');
  const mine = CLAIMS.filter(c => c.stock === state.ipo);
  const claims = mine.map(c => ({id:c.id, ข้อความ:c.text, ผลตรวจ:scoreClaim(c).verdict, หมายเหตุ:c.why || ''}));
  const sample = await getSampler();
  const fallback = () => {
    const lt = text.toLowerCase();
    const hit = /ปันผล|dividend/.test(lt) ? mine.find(c => c.text.includes('ปันผล')) : /กำไร|profit/.test(lt) ? mine.find(c => c.text.includes('กำไร')) : /ยอดขาย|รายได้|sales|revenue/.test(lt) ? mine.find(c => c.text.includes('ยอดขาย') || c.text.includes('รายได้')) : null;
    out.innerHTML = hit ? `${t('ax.near')} <b>${esc(hit.text)}</b> ${t('ax.verdict')} <span class="chip ${scoreClaim(hit).cls}">${verdictLabel(scoreClaim(hit).verdict)}</span>` : t('ax.notFound');
    st.textContent = t('ax.kwMode');
  };
  if (!sample){ fallback(); btn.disabled = false; return; }
  if (sample.provider && !aiConsented() && !(await askConsent(out, sample.provider))){ fallback(); btn.disabled = false; return; }
  try {
    const v = await sample.json(`เทียบข้อความข่าวที่ผู้ใช้วางมา กับรายการข่าวที่ตรวจแล้วของหุ้น ${IPOS[state.ipo].ticker} ตอบเป็น JSON เท่านั้นในรูปแบบ {"claimId": "id หรือ null", "match": "ตรงกัน|ขัดกัน|ไม่พบ", "reason": "เหตุผล${LANG === 'en' ? 'ภาษาอังกฤษ' : 'ภาษาไทย'}ไม่เกิน 2 ประโยค"} ถ้าข้อความอ้างตัวเลขที่ไม่มีในรายการ ให้ match เป็น "ไม่พบ" และบอกว่ายังยืนยันไม่ได้\n\nรายการข่าวที่ตรวจแล้ว: ` + JSON.stringify(claims) + '\n\nข้อความที่ผู้ใช้วาง: ' + text, {modelTier:'quick', cache:false});
    const c = CLAIMS.find(x => x.id === v.claimId);
    const cls = v.match === 'ตรงกัน' ? 'c-good' : v.match === 'ขัดกัน' ? 'c-crit' : 'c-warn';
    out.innerHTML = `<span class="chip ${cls}">${esc(matchLabel(v.match))}</span> ${c ? t('ax.vs') + ' <b>' + esc(c.text) + '</b> ' : ''}<div style="margin-top:4px">${esc(v.reason || '')}</div>`;
    st.textContent = '';
    auditLog({kind:'ai', where:t('ax.whereNews', {tk:IPOS[state.ipo].ticker}), q:text.slice(0, 300), a:matchLabel(v.match) + (c ? ' · ' + t('ax.vs') + ' ' + c.text : '') + (v.reason ? ' · ' + v.reason : ''), model:sample.provider || ''});
  } catch(e){ fallback(); auditLog({kind:'error', where:t('ax.whereNews', {tk:IPOS[state.ipo].ticker}), q:text.slice(0, 300), problems:[(e && (e.code || e.message)) || 'error']}); }
  btn.disabled = false;
}

