/* ================= global chat (bottom dock) ================= */
const gchat = [];
const todayThai = () => { const t = todayISO(); return fmtD(t); };
function appContext(){
  const stocks = Object.values(IPOS).map(s => ({หุ้น:s.ticker, แบรนด์:s.brand, หมวด:s.sector, ธุรกิจ:s.what, ตัวเลขหลัก:s.kv.map(([l, v, u]) => l + ' ' + v + ' ' + u), สัญญาณที่พบ:foundCount(s) + ' จาก 6 เรื่อง', สรุป:s.summary, อยู่ในกองทุน:fundsHolding(s.id).map(i => FUNDS[i].code)}));
  const funds = Object.values(FUNDS).map(f => { const st = fundStatus(f); return {รหัส:f.code, ชื่อ:f.name, ประเภท:TYPE_NAME[f.type], บลจ:f.amc, ดัชนี:f.index || undefined, ระดับความเสี่ยง:f.risk || 'ยังไม่มีข้อมูล', ขั้นต่ำ:f.min ? f.min + ' บาท' : 'ยังไม่มีข้อมูล', ช่วงเสนอขาย:st ? fmtP(f) : undefined, สถานะ:st ? st.label : undefined, อายุกอง:f.term, นโยบาย:f.what || f.tag, ที่มา:f.srcs.map(s => s[1])}; });
  return JSON.stringify({วันนี้:todayThai(), หุ้นในแอป:stocks, กองทุน:funds, ดัชนี:Object.values(INDEXES).map(ix => ({ชื่อ:ix.name, คืออะไร:ix.plain, หุ้นในแอป:ix.stocks.map(s => IPOS[s].ticker)})), กองทุนที่ผู้ใช้ติดตาม:state.watch.map(id => FUNDS[id].code)});
}
function gsys(){
  let focus = '';
  if (state.screen === 'ipo' && IPOS[state.ipo]) focus = '\n\nผู้ใช้กำลังดูการ์ดหุ้นนี้อยู่ เมื่อใช้ข้อเท็จจริงของหุ้นนี้ ' + CITE_RULE + '\n' + factsText(factsOf(IPOS[state.ipo]));
  if (state.screen === 'fund' && FUNDS[state.fund]) focus = '\n\nผู้ใช้กำลังดูกองทุนนี้อยู่: ' + FUNDS[state.fund].code;
  return 'คุณคือน้องฮูก ผู้ช่วยในแอป Trinity 2.0 ' + t('ai.replyLang') + ' สั้น ไม่เกิน 6 บรรทัด ใช้เฉพาะข้อมูลแอปด้านล่าง ห้ามเดาหรือใช้ความรู้ภายนอก ห้ามทักทายหรือแนะนำตัว ตอบคำถามเลย ถ้าคำถามไม่ได้บอกว่าหุ้นหรือกองทุนไหน ให้ถามกลับสั้นๆ ว่าหมายถึงตัวไหน ถ้าข้อมูลด้านล่างตอบคำถามไม่ได้เลย ให้ตอบด้วยประโยคนี้ประโยคเดียว: ' + NOFACT_APP + ' ห้ามแนะนำให้ซื้อหรือขาย ห้ามบอกว่ากองไหนดีกว่า ห้ามทำนายราคาหรือผลตอบแทนในอนาคต ถ้าถูกถามว่าจะขึ้นหรือลง หรือจะได้ผลตอบแทนเท่าไร ให้ตอบว่าไม่มีใครรู้อนาคต แล้วชี้ไปที่การ์ดสถานการณ์จำลองและกราฟย้อนหลังในแอป ราคาตลาดบนเว็บสาธารณะเป็นข้อมูลจำลองสำหรับเดโม ห้ามอ้างเป็นราคาตลาดจริง เมื่อพูดถึงกองทุนที่เสนอขายให้บอกวันปิดขาย ปิดท้ายด้วยบรรทัด "ที่มา:" ตามด้วยชื่อแหล่งที่อยู่ในข้อมูล หรือ "ข้อมูลในแอป Trinity 2.0" ห้ามเขียนคำว่า JSON ห้ามใช้ markdown\n\nข้อมูลแอป:\n' + appContext() + focus;
}
function gSuggestions(){
  if (state.screen === 'fund' && FUNDS[state.fund]) { const c = FUNDS[state.fund].code; return [t('ch.sFund1', {c}), t('ch.sFund2', {c}), t('ch.sOpen')]; }
  if (state.screen === 'funds') return [t('ch.sOpen'), t('ch.sIpoVs'), t('ch.sTerm'), t('ch.sIn', {tk:'KBANK'})];
  if (state.screen === 'ipo' && IPOS[state.ipo]) { const tk = IPOS[state.ipo].ticker; return [t('ch.sSum', {tk}), t('ch.sIn', {tk}), t('ch.sGloss')]; }
  return [t('ch.sOpen'), t('ch.sIndex'), t('ch.sIn', {tk:'CPALL'}), t('ch.sTerm')];
}
function gContextLabel(){
  if (state.screen === 'ipo' && IPOS[state.ipo]) return t('ch.ctxStock', {tk:IPOS[state.ipo].ticker});
  if (state.screen === 'fund' && FUNDS[state.fund]) return t('ch.ctxFund', {c:FUNDS[state.fund].code});
  if (state.screen === 'funds') return t('ch.ctxFunds');
  return t('ch.ctxAll');
}
/* offline answer built only from the app's own data */
function gLocal(q){
  const lq = q.toLowerCase(), open = type => Object.values(FUNDS).filter(f => f.type === type && fundStatus(f) && fundStatus(f).s !== 'closed').sort((a, b) => a.to.localeCompare(b.to));
  const line = f => `${f.code}: ${fundStatus(f).label} (${fmtP(f)})`;
  const stock = Object.values(IPOS).find(s => { const br = s.brand.split(' · ')[0].toLowerCase(); return new RegExp('(^|[^a-z0-9])' + s.ticker.toLowerCase() + '([^a-z0-9]|$)').test(lq) || (br.length >= 3 && lq.includes(br)); });
  const fund = Object.values(FUNDS).find(f => lq.includes(f.code.toLowerCase()));
  if (fund) return `${fund.code} ${fund.name}\n${fund.what || fund.tag}\n` + t('ch.src', {s:fund.srcs[0][1]});
  if (stock) { const fs = fundsHolding(stock.id).map(i => FUNDS[i].code); return /กองทุน|อยู่ใน|ถือ|fund|hold/.test(lq) ? `${stock.ticker} ${fs.length ? t('ch.lIn', {list:fs.join(', ')}) : t('ch.lNotIn')}\n` + t('ch.srcApp') : `${stock.ticker}: ${stock.summary}\n` + t('ch.srcCard'); }
  if (/ipo|เปิดขาย|เสนอขาย|ออกใหม่|on sale|offer/.test(lq)) { const l = open('ipo').concat(open('term')); return l.length ? t('ch.lOpen') + '\n' + l.map(line).join('\n') + '\n' + t('ch.src', {s:'InfoQuest, Finnomena'}) : t('ch.lNoOpen'); }
  if (/term|ครบกำหนด|พันธบัตร|ตราสารหนี้|bond/.test(lq)) return t('ch.lTerm') + '\n' + open('term').map(line).join('\n') + '\n' + t('ch.src', {s:'Finnomena'});
  if (/ติดตาม|watch|follow/.test(lq)) return state.watch.length ? t('ch.lWatch', {list:state.watch.map(id => FUNDS[id].code).join(', ')}) : t('ch.lNoWatch');
  return null;
}
function gRender(){
  const log = document.getElementById('gchatlog');
  log.innerHTML = gchat.length ? gchat.map(bubbleHTML).join('') : `<div class="bubble ai">${t('ch.hello')}</div>`;
  document.getElementById('gsuggest').innerHTML = gSuggestions().map(q => `<button type="button" data-gask="${esc(q)}">${esc(q)}</button>`).join('');
  log.scrollTop = log.scrollHeight;
}
function setInert(on){ ['app', 'aibar'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = on; }); const n = document.querySelector('.tabbar'); if (n) n.inert = on; }
function openSheet(){
  const s = document.getElementById('sheet');
  document.getElementById('sheetctx').textContent = gContextLabel();
  gRender(); s.hidden = false; setInert(true);
  setTimeout(() => document.getElementById('ginput').focus(), 30);
}
function closeSheet(){ document.getElementById('sheet').hidden = true; setInert(false); const b = document.getElementById('aibar'); if (!b.hidden) b.focus(); }
let gBusy = false;
async function gask(q){
  if (gBusy) return;
  const status = document.getElementById('gstatus'), logEl = document.getElementById('gchatlog');
  const pii = piiIn(q);
  if (pii.length){ status.textContent = PII_MSG(pii); document.getElementById('ginput').focus(); auditLog({kind:'pii', where:t('ch.where', {ctx:gContextLabel()}), q:PII_LOGQ(pii)}); return; }
  if (isAdviceQ(q)){
    const m = adviceAnswer(state.screen === 'ipo' ? IPOS[state.ipo] : null, q);
    gchat.push({role:'user', content:q}, m);
    gRender(); status.textContent = ''; auditLog({kind:'rule', where:t('ch.where', {ctx:gContextLabel()}), q, a:m.content, cites:m.checked.cites}); return;
  }
  gBusy = true;
  const pre = await getSampler();
  if (pre && pre.provider && !aiConsented() && !(await askConsent(logEl, pre.provider))){
    gBusy = false; const a = gLocal(q);
    if (a){ gchat.push({role:'user', content:q}, {role:'assistant', content:a}); gRender(); }
    status.textContent = a ? t('ch.declA') : t('ch.declN');
    auditLog({kind:'declined', where:t('ch.where', {ctx:gContextLabel()}), q, a:a || ''});
    return;
  }
  gchat.push({role:'user', content:q}); gRender(); document.getElementById('ginput').focus();
  const bubble = document.createElement('div'); bubble.className = 'bubble ai'; bubble.textContent = t('ch.reading');
  logEl.appendChild(bubble); logEl.scrollTop = logEl.scrollHeight; status.textContent = '';
  const done = (text, note) => { bubble.textContent = text; gchat.push({role:'assistant', content:text}); status.textContent = note || ''; logEl.scrollTop = logEl.scrollHeight; gBusy = false; };
  try {
    const sample = await getSampler();
    if (!sample){ const a = gLocal(q); auditLog({kind:'offline', where:t('ch.where', {ctx:gContextLabel()}), q, a:a || ''}); if (a) return done(a, t('ch.offlineSt')); return done(t('ch.offlineAns'), ''); }
    const msgs = [{role:'user', content:gsys() + '\n\nคำถามแรก: ' + gchat[0].content}];
    for (let i = 1; i < gchat.length; i++) msgs.push({role:gchat[i].role, content:gchat[i].content});
    const sys = msgs[0].content;
    const res = await sample(msgs, {cache:false, modelTier:'quick'});
    bubble.textContent = t('ch.checking');
    const facts = state.screen === 'ipo' && IPOS[state.ipo] ? factsOf(IPOS[state.ipo]) : [];
    const v = verifyAnswer(res.text, {data:sys, question:q, facts, needCite:false});
    const m = checkedMessage(res.text, v); gchat.push(m);
    auditLog({kind:v.ok ? 'ai' : 'blocked', where:t('ch.where', {ctx:gContextLabel()}), q, a:res.text, problems:v.problems, cites:v.cited, model:res.model || sample.provider || '', prompt:sys});
    bubble.outerHTML = bubbleHTML(m); logEl.scrollTop = logEl.scrollHeight;
    status.textContent = (v.ok ? '' : t('ax.blocked')) + (sample.provider ? t('ax.from', {p:sample.provider}) : '');
    gBusy = false;
  } catch(e){
    const a = gLocal(q);
    auditLog({kind:'error', where:t('ch.where', {ctx:gContextLabel()}), q, a:a || '', problems:[(e && (e.code || e.message)) || 'error']});
    if (a) done(a, e && e.code === 'rate_limited' ? t('ch.rateA') : t('ch.appA'));
    else { bubble.remove(); gchat.pop(); status.textContent = e && e.code === 'rate_limited' ? t('ax.rate') : t('ch.fail'); gBusy = false; gRender(); }
  }
}
function bindDock(){
  document.getElementById('aibar').addEventListener('click', openSheet);
  document.getElementById('sheetclose').addEventListener('click', closeSheet);
  document.getElementById('gform').addEventListener('submit', e => { e.preventDefault(); const i = document.getElementById('ginput'), v = i.value.trim(); if (v){ i.value = ''; gask(v); } });
  document.getElementById('gsuggest').addEventListener('click', e => { const b = e.target.closest('[data-gask]'); if (b) gask(b.dataset.gask); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.getElementById('sheet').hidden) closeSheet(); });
  document.getElementById('sheet').addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...document.getElementById('sheet').querySelectorAll('button,input')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });
}

