/* ================= one account, login security, basic asset allocation =================
   Judges' feedback: users were unsure whether to open a stock account or a fund account. One account can hold both
   (look at SCB). Show basic asset allocation. Mentors: login must show care for security.

   1. One-account opening (screen 'kyc'): a walk-through of the KYC/CDD process from the team's BPMN
      (Drive folder "TnityHack"): PDPA consent -> identity (DOPA, liveness, face match) -> screening (sanction, PEP,
      adverse media) -> CDD (profile, source of funds, beneficial owner) -> risk score -> EDD and senior approval when
      the risk is high -> open the account, bind a bank account in the user's own name, keep an audit trail ->
      review on a cycle. Age 18-19: a parent or guardian also has to agree, right after the identity step. One KYC, one suitability test and one bank account serve both the stock and the fund account.
      DEMO ONLY: no ID number, photo, name or bank number is asked for. Answers are multiple choice, kept in memory
      for this visit and never saved or sent. Only the age band (18-19 / 20+) is remembered in this browser.
   2. Login security (screen 'secure'): set a 6-digit PIN, lock, unlock. Weak PINs are refused and 5 wrong tries lock
      the pad. The PIN lives only in this page's memory. The card lists what the real app would add.
   3. Basic asset allocation (screen 'alloc'): a short 4-question risk quiz (a learning version, not the SEC
      suitability test) gives a level 1-4 and a sample mix of stocks / bonds / gold, compared with the demo portfolio.
      Textbook ranges, not advice. */

/* ---------- 1. one account ---------- */
const KYC_STEPS = ['consent', 'id', 'screen', 'cdd', 'suit', 'bank', 'done'];
/* under 20 is a minor in Thai law, so 18-19 gets one more step */
const kycAge = () => typeof obGet === 'function' ? obGet().age : '20+';
function kycSteps(){ return kycAge() === '18-19' ? KYC_STEPS.flatMap(s => s === 'id' ? ['id', 'parent'] : [s]) : KYC_STEPS; }
var KYC = null;
function kycReset(){ KYC = {consent:{req:false, mkt:false}, id:false, parent:false, cdd:{job:'', src:'', inc:'', ubo:''}, suit:null, bank:'', log:[]}; }
kycReset();
function kycLog(key){ if (!KYC.log.some(x => x[1] === key)) KYC.log.push([new Date().toTimeString().slice(0, 8), key]); }
const CDD_OPTS = {job:['student', 'employee', 'freelance', 'business', 'pep'], src:['salary', 'parents', 'business', 'other'],
  inc:['lt15', '15to50', '50to100', 'gt100'], ubo:['self', 'other']};
/* customer risk score for AML (low / medium / high): high goes to EDD and senior approval, as in the BPMN */
function kycRisk(c){
  if (!c || !c.job || !c.src || !c.inc || !c.ubo) return null;
  let p = 0;
  if (c.job === 'pep') p += 4;
  if (c.ubo === 'other') p += 4;
  if (c.src === 'other') p += 2;
  if (c.src === 'business' || c.job === 'business' || c.job === 'freelance') p += 1;
  if (c.job === 'student' && (c.inc === '50to100' || c.inc === 'gt100')) p += 2; /* income does not fit the job */
  return p >= 4 ? 'high' : p >= 2 ? 'medium' : 'low';
}
const kycDone = s => {
  if (s === 'consent') return KYC.consent.req && !!kycAge();
  if (s === 'id') return KYC.id;
  if (s === 'parent') return KYC.parent;
  if (s === 'screen') return KYC.id;
  if (s === 'cdd') return !!kycRisk(KYC.cdd);
  if (s === 'suit') return !!KYC.suit;
  if (s === 'bank') return !!KYC.bank;
  return true;
};
function kycBar(i){
  const steps = kycSteps(), n = steps.length;
  return `<div class="kycbar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}" aria-label="${t('ac.stepN', {i:i + 1, n})}">
    ${steps.map((s, k) => `<i class="${k < i ? 'ok' : k === i ? 'cur' : ''}"></i>`).join('')}</div>
    <p class="small muted kycstep">${t('ac.stepN', {i:i + 1, n})} · ${t('ac.s.' + steps[i])}</p>`;
}
const kycOpt = (group, val, cur) => `<button type="button" data-kyc="${group}" data-v="${val}" aria-pressed="${cur === val}">${t('ac.o.' + group + '.' + val)}</button>`;
function kycBody(s){
  if (s === 'consent') return `<h3>${t('ac.consentT')}</h3><p class="small">${t('ac.consentD')}</p>
    <label class="ack"><input type="checkbox" data-kycc="req" ${KYC.consent.req ? 'checked' : ''}><span><b>${t('ac.cReq')}</b> ${t('ac.cReqSub')}</span></label>
    <label class="ack"><input type="checkbox" data-kycc="mkt" ${KYC.consent.mkt ? 'checked' : ''}><span><b>${t('ac.cMkt')}</b> ${t('ac.cMktSub')}</span></label>
    ${typeof ageBtns === 'function' ? `<p class="small" style="margin:14px 0 0"><b>${t('ac.ageQ')}</b> ${t('ac.ageD')}</p>${ageBtns()}` : ''}
    <p class="small muted">${t('ac.consentNote')}</p>`;
  if (s === 'id') return `<h3>${t('ac.idT')}</h3><p class="small">${t('ac.idD')}</p>
    <ul class="kyccheck">${['dopa', 'live', 'face'].map(k => `<li class="${KYC.id ? 'ok' : ''}"><b>${t('ac.id.' + k)}</b><span>${t('ac.id.' + k + 'Sub')}</span></li>`).join('')}</ul>
    ${KYC.id ? `<p class="small good">${t('ac.idOk')}</p>` : `<button type="button" class="btn" data-kycid>${t('ac.idBtn')}</button>`}
    <p class="small muted">${t('ac.idNote')}</p>`;
  if (s === 'parent') return `<h3>${t('ac.paT')}</h3><p class="small">${t('ac.paD')}</p>
    <ul class="kyccheck">${['id', 'rel', 'ok'].map(k => `<li class="${KYC.parent ? 'ok' : ''}"><b>${t('ac.pa.' + k)}</b><span>${t('ac.pa.' + k + 'Sub')}</span></li>`).join('')}</ul>
    ${KYC.parent ? `<p class="small good">${t('ac.paOk')}</p>` : `<button type="button" class="btn" data-kycparent>${t('ac.paBtn')}</button>`}
    <p class="small muted">${t('ac.paNote')}</p>`;
  if (s === 'screen') return `<h3>${t('ac.scT')}</h3><p class="small">${t('ac.scD')}</p>
    <ul class="kyccheck">${['sanction', 'pep', 'media'].map(k => `<li class="ok"><b>${t('ac.sc.' + k)}</b><span>${t('ac.sc.' + k + 'Sub')}</span></li>`).join('')}</ul>
    <p class="small muted">${t('ac.scNote')}</p>`;
  if (s === 'cdd'){
    const r = kycRisk(KYC.cdd);
    return `<h3>${t('ac.cddT')}</h3><p class="small">${t('ac.cddD')}</p>
    ${Object.keys(CDD_OPTS).map(g => `<p class="small" style="margin:10px 0 4px"><b>${t('ac.q.' + g)}</b></p><div class="quick" role="group" aria-label="${t('ac.q.' + g)}">${CDD_OPTS[g].map(v => kycOpt(g, v, KYC.cdd[g])).join('')}</div>`).join('')}
    ${r ? `<div class="card kycrisk ${r}"><b>${t('ac.risk.' + r)}</b><p class="small" style="margin:4px 0 0">${t('ac.riskD.' + r)}</p></div>` : ''}`;
  }
  if (s === 'suit') return `<h3>${t('ac.suitT')}</h3><p class="small">${t('ac.suitD')}</p>${allocQuizHTML('kyc')}`;
  if (s === 'bank') return `<h3>${t('ac.bankT')}</h3><p class="small">${t('ac.bankD')}</p>
    <div class="quick" role="group" aria-label="${t('ac.bankT')}">${['kbank', 'scb', 'bbl', 'ktb', 'bay'].map(b => `<button type="button" data-kycbank="${b}" aria-pressed="${KYC.bank === b}">${t('ac.bank.' + b)}</button>`).join('')}</div>
    ${KYC.bank ? `<p class="small good">${t('ac.bankOk', {b:t('ac.bank.' + KYC.bank)})}</p>` : ''}
    <p class="small muted">${t('ac.bankNote')}</p>`;
  /* done */
  const r = kycRisk(KYC.cdd), high = r === 'high', lv = KYC.suit;
  return `<h3>${t(high ? 'ac.pendT' : 'ac.doneT')}</h3>
    ${high ? `<div class="card kycrisk high"><b>${t('ac.eddT')}</b><p class="small" style="margin:4px 0 0">${t('ac.eddD')}</p></div>` : ''}
    <div class="card oneacct"><span class="chip c-info">${t('ac.demoNo')}</span>
      <b class="num">TRN-DEMO-${String(1000 + KYC.log.length * 37).slice(-4)}</b>
      <div class="oa2"><div><b>${t('ac.subStock')}</b><small>${t('ac.subStockSub')}</small></div><div><b>${t('ac.subFund')}</b><small>${t('ac.subFundSub')}</small></div></div>
      <p class="small" style="margin:8px 0 0">${t('ac.shared', {lv:lv || '–', b:KYC.bank ? t('ac.bank.' + KYC.bank) : '–'})}</p></div>
    <h3 class="fh" style="margin-left:0">${t('ac.auditT')}</h3>
    <ol class="small audit">${KYC.log.filter(([, k]) => k !== 'parent' || kycSteps().includes(k)).map(([tm, k]) => `<li><span class="num">${tm}</span> ${t('ac.log.' + k)}</li>`).join('')}</ol>
    <p class="small muted">${t('ac.monitor')}</p>
    <div class="openbtns"><button type="button" class="btn" data-gosecure>${t('ac.toSecure')}</button><button type="button" class="ghostbtn" data-goalloc>${t('ac.toAlloc')}</button></div>`;
}
function kycScreen(){
  const steps = kycSteps(), i = Math.max(0, Math.min(steps.length - 1, state.kycS | 0)), s = steps[i];
  const intro = i === 0 ? `<div class="card oneacct intro"><b>${t('ac.introT')}</b><p class="small" style="margin:4px 0 0">${t('ac.introD')}</p></div>` : '';
  const nav = s === 'done' ? '' : `<div class="openbtns">${i ? `<button type="button" class="ghostbtn" data-kycgo="${i - 1}">${t('ac.back')}</button>` : ''}<button type="button" class="btn" data-kycgo="${i + 1}" ${kycDone(s) ? '' : 'disabled'}>${t('ac.next')}</button></div>`;
  return pageTop(t('ac.title'), t('ac.chip')) + `<div class="buywrap kyc">${intro}${kycBar(i)}<div class="card">${kycBody(s)}</div>${nav}
    <p class="disclaimer" style="padding:0;margin:0">${t('ac.disc')}</p></div>`;
}

/* ---------- 2. login security ---------- */
var PIN = {set:null, entry:'', confirm:null, mode:'set', tries:0, lockUntil:0, msg:''};
const WEAK_PINS = ['123456', '654321', '000000', '111111', '121212', '112233', '123123', '012345', '999999', '555555', '666666', '888888', '987654'];
function pinWeak(p){
  if (!/^\d{6}$/.test(p)) return 'len';
  if (/^(\d)\1{5}$/.test(p) || WEAK_PINS.includes(p)) return 'common';
  const d = p.split('').map(Number), up = d.every((x, i) => !i || x === (d[i - 1] + 1) % 10), dn = d.every((x, i) => !i || x === (d[i - 1] + 9) % 10);
  if (up || dn) return 'seq';
  if (/^(\d\d)\1\1$/.test(p) || /^(\d\d\d)\1$/.test(p)) return 'repeat';
  return '';
}
const PIN_MAX_TRIES = 5, PIN_LOCK_MS = 30000;
/* one digit pressed; returns the new mode for tests */
function pinPress(dg, now = Date.now()){
  if (PIN.mode === 'locked' && now < PIN.lockUntil) return PIN.mode;
  if (PIN.mode === 'locked'){ PIN.mode = 'unlock'; PIN.tries = 0; }
  if (dg === 'del'){ PIN.entry = PIN.entry.slice(0, -1); return PIN.mode; }
  if (PIN.entry.length >= 6) return PIN.mode;
  PIN.entry += dg; PIN.msg = '';
  if (PIN.entry.length < 6) return PIN.mode;
  const e = PIN.entry; PIN.entry = '';
  if (PIN.mode === 'set'){
    const w = pinWeak(e); if (w){ PIN.msg = 'weak.' + w; return PIN.mode; }
    PIN.confirm = e; PIN.mode = 'confirm'; return PIN.mode;
  }
  if (PIN.mode === 'confirm'){
    if (e !== PIN.confirm){ PIN.confirm = null; PIN.mode = 'set'; PIN.msg = 'mismatch'; return PIN.mode; }
    PIN.set = e; PIN.confirm = null; PIN.mode = 'ready'; PIN.msg = 'saved'; return PIN.mode;
  }
  if (PIN.mode === 'unlock'){
    if (e === PIN.set){ PIN.mode = 'ready'; PIN.tries = 0; PIN.msg = 'unlocked'; return PIN.mode; }
    PIN.tries++;
    if (PIN.tries >= PIN_MAX_TRIES){ PIN.mode = 'locked'; PIN.lockUntil = now + PIN_LOCK_MS; PIN.msg = 'locked'; return PIN.mode; }
    PIN.msg = 'wrong'; return PIN.mode;
  }
  return PIN.mode;
}
function pinReset(){ PIN = {set:null, entry:'', confirm:null, mode:'set', tries:0, lockUntil:0, msg:''}; }
function pinPadHTML(){
  const m = PIN.mode, dots = Array.from({length:6}, (_, i) => `<i class="${i < PIN.entry.length ? 'on' : ''}"></i>`).join('');
  const head = t('ac.pin.' + m), msg = PIN.msg ? t('ac.pinMsg.' + PIN.msg, {n:PIN_MAX_TRIES - PIN.tries}) : '';
  if (m === 'ready') return `<div class="pinbox"><b>${head}</b><p class="small ${PIN.msg ? 'good' : ''}">${msg}</p><div class="openbtns"><button type="button" class="btn" data-pinlock>${t('ac.pinLock')}</button><button type="button" class="ghostbtn" data-pinreset>${t('ac.pinReset')}</button></div></div>`;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  return `<div class="pinbox"><b>${head}</b><div class="pindots" aria-label="${t('ac.pinDots', {n:PIN.entry.length})}">${dots}</div>
    <p class="small ${PIN.msg === 'wrong' || PIN.msg === 'locked' || PIN.msg.startsWith('weak') || PIN.msg === 'mismatch' ? 'bad' : ''}" aria-live="polite">${msg || '&nbsp;'}</p>
    <div class="pinpad">${keys.map(k => k ? `<button type="button" data-pin="${k}" ${m === 'locked' ? 'disabled' : ''} aria-label="${k === 'del' ? t('ac.pinDel') : k}">${k === 'del' ? '⌫' : k}</button>` : '<span></span>').join('')}</div></div>`;
}
function secureScreen(){
  return pageTop(t('ac.secT'), t('ac.chip')) + `<div class="buywrap">
    <div class="card"><p class="small" style="margin:0 0 10px">${t('ac.secD')}</p><div id="pinwrap">${pinPadHTML()}</div>
    <p class="small muted" style="margin:10px 0 0">${t('ac.pinNote')}</p></div>
    <div class="card"><b>${t('ac.realT')}</b><ul class="small txrules">${t('ac.real').split('|').map(x => `<li>${x}</li>`).join('')}</ul></div>
    <div class="card"><b>${t('ac.webT')}</b><ul class="small txrules">${t('ac.web').split('|').map(x => `<li>${x}</li>`).join('')}</ul></div></div>`;
}

/* ---------- 3. basic asset allocation ---------- */
const ALLOC_Q = [['h', [1, 2, 3, 4]], ['drop', [1, 2, 3, 4]], ['emerg', [1, 2, 3, 4]], ['exp', [1, 2, 3, 4]]];
/* textbook ranges for learning (percent of money you invest, after an emergency fund) */
const ALLOC = {1:{stock:[10, 20], bond:[70, 85], gold:[5, 10]}, 2:{stock:[25, 40], bond:[50, 65], gold:[5, 10]},
  3:{stock:[45, 60], bond:[30, 45], gold:[5, 10]}, 4:{stock:[65, 80], bond:[10, 25], gold:[5, 10]}};
var ALLOC_A = {};
function allocLevel(a){
  if (!a || ALLOC_Q.some(([k]) => !a[k])) return null;
  const s = ALLOC_Q.reduce((x, [k]) => x + a[k], 0);
  let lv = s <= 7 ? 1 : s <= 10 ? 2 : s <= 13 ? 3 : 4;
  if (a.h === 1) lv = 1;                    /* money needed within a year: keep it safe */
  if (a.emerg === 1) lv = Math.min(lv, 2);   /* no emergency fund yet: build that first */
  return lv;
}
const alMid = r => (r[0] + r[1]) / 2;
function allocTarget(lv){ const a = ALLOC[lv]; if (!a) return null; const s = alMid(a.stock) + alMid(a.bond) + alMid(a.gold);
  return {stock:alMid(a.stock) / s * 100, bond:alMid(a.bond) / s * 100, gold:alMid(a.gold) / s * 100}; }
/* what the demo portfolio holds now, by asset class: stock funds count as stocks, bond funds (risk 4 or less) as bonds */
function allocNow(){
  if (typeof port !== 'function') return null;
  const p = port(), g = typeof LIVE !== 'undefined' && LIVE.gold ? LIVE.gold.barBuy : 0;
  let stock = Object.entries(p.stocks || {}).reduce((a, [id, h]) => a + h.q * (typeof pxOf === 'function' ? pxOf(id) : 0), 0), bond = 0;
  Object.entries(p.funds || {}).forEach(([id, h]) => { const f = FUNDS[id]; if (f && f.risk && f.risk <= 4) bond += h.amt; else stock += h.amt; });
  const gold = (p.gold ? p.gold.w : 0) * g, tot = stock + bond + gold;
  return tot > 0 ? {stock:stock / tot * 100, bond:bond / tot * 100, gold:gold / tot * 100, tot} : {stock:0, bond:0, gold:0, tot:0};
}
function allocQuizHTML(where){
  const a = where === 'kyc' ? (KYC.suitA || (KYC.suitA = {})) : ALLOC_A;
  return ALLOC_Q.map(([k, vals]) => `<p class="small" style="margin:10px 0 4px"><b>${t('al.q.' + k)}</b></p>
    <div class="quick" role="group" aria-label="${t('al.q.' + k)}">${vals.map(v => `<button type="button" data-alq="${k}" data-v="${v}" data-where="${where}" aria-pressed="${a[k] === v}">${t('al.o.' + k + v)}</button>`).join('')}</div>`).join('')
    + (allocLevel(a) ? `<p class="small good" style="margin:10px 0 0">${t('al.level', {n:allocLevel(a)})} · ${t('al.lv' + allocLevel(a))}</p>` : '');
}
const alBars = (o, cls) => `<div class="albar alplan ${cls}">${['stock', 'bond', 'gold'].map(k => o[k] > 0 ? `<i class="ac-${k}" style="flex:${o[k]}"></i>` : '').join('')}</div>`;
function allocResultHTML(lv){
  const a = ALLOC[lv], tg = allocTarget(lv), now = allocNow();
  const rng = k => `${a[k][0]}–${a[k][1]}%`;
  let gap = '';
  if (now && now.tot > 0){
    const d = ['stock', 'bond', 'gold'].map(k => [k, now[k] - tg[k]]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
    gap = Math.abs(d[1]) < 10 ? t('al.gapOk') : t(d[1] > 0 ? 'al.gapMore' : 'al.gapLess', {k:t('al.k.' + d[0]), p:Math.round(Math.abs(d[1]))});
  }
  const ex = {stock:['k-set50', 'kfs100'], bond:['k-esgsi', 'k-gbrmf']};
  return `<div class="card"><b>${t('al.planT', {n:lv})}</b><p class="small" style="margin:4px 0 8px">${t('al.lv' + lv)}</p>
    ${alBars(tg, '')}
    <ul class="allegend">${['stock', 'bond', 'gold'].map(k => `<li><i class="ac-${k}"></i>${t('al.k.' + k)} <b class="num">${rng(k)}</b></li>`).join('')}</ul>
    ${now && now.tot > 0 ? `<p class="small" style="margin:12px 0 4px"><b>${t('al.nowT')}</b></p>${alBars(now, '')}
      <ul class="allegend">${['stock', 'bond', 'gold'].map(k => `<li><i class="ac-${k}"></i>${t('al.k.' + k)} <b class="num">${Math.round(now[k])}%</b></li>`).join('')}</ul>
      <p class="small" style="margin:6px 0 0">${gap}</p>` : `<p class="small muted" style="margin:10px 0 0">${t('al.nowNone')}</p>`}
    </div>
    <div class="card warnbox small"><b>${t('al.emergT')}</b> ${t('al.emergD')}</div>
    <div class="card"><b class="small">${t('al.exT')}</b>
      ${['stock', 'bond'].map(k => `<p class="small" style="margin:6px 0 4px">${t('al.k.' + k)}</p><div class="fundrow">${ex[k].filter(id => FUNDS[id]).map(id => `<button type="button" class="fchip" data-fund="${id}"><b>${FUNDS[id].code}</b><span>${t('pz.min', {n:(FUNDS[id].min || 0).toLocaleString('en-US')})}</span></button>`).join('')}</div>`).join('')}
      <p class="small" style="margin:6px 0 4px">${t('al.k.gold')}</p><div class="fundrow"><button type="button" class="fchip" data-buygold><b>${t('al.goldBtn')}</b><span>${t('al.goldSub')}</span></button></div>
      <p class="small muted" style="margin:8px 0 0">${t('al.exNote')}</p></div>`;
}
function allocScreen(){
  const lv = allocLevel(ALLOC_A);
  return pageTop(t('al.title'), t('al.chip')) + `<div class="buywrap">
    <div class="card"><p class="small" style="margin:0">${t('al.intro')}</p>${allocQuizHTML('alloc')}</div>
    ${lv ? allocResultHTML(lv) : ''}
    <p class="disclaimer" style="padding:0;margin:0">${t('al.disc')}</p></div>`;
}
function allocEntry(){ return `<button type="button" class="duecard" data-goalloc><b>${t('al.entry')}</b><small>${t('al.entrySub')}</small></button>`; }

if (typeof PORT_SCREENS !== 'undefined') Object.assign(PORT_SCREENS, {kyc:kycScreen, secure:secureScreen, alloc:allocScreen});

/* ---------- events ---------- */
if (typeof document !== 'undefined'){
  const here = () => ({screen:state.screen, pt:state.pt, pf:state.pf, fund:state.fund});
  document.addEventListener('click', e => {
    const tg = e.target && e.target.closest ? e.target : null; if (!tg) return;
    if (tg.closest('[data-gokyc]')){ kycReset(); kycLog('start'); go({screen:'kyc', kycS:0, back:here()}); return; }
    if (tg.closest('[data-gosecure]')){ go({screen:'secure', back:here()}); return; }
    if (tg.closest('[data-goalloc]')){ go({screen:'alloc', back:here()}); return; }
    const kg = tg.closest('[data-kycgo]');
    if (kg){ const to = +kg.dataset.kycgo, from = state.kycS | 0, steps = kycSteps();
      if (to > from) kycLog(steps[from]);
      if (steps[to] === 'done') kycLog(kycRisk(KYC.cdd) === 'high' ? 'edd' : 'open');
      go({kycS:to}, {replace:true}); return; }
    const kb = tg.closest('[data-kyc]');
    if (kb){ KYC.cdd[kb.dataset.kyc] = kb.dataset.v; rerender(true); return; }
    if (tg.closest('[data-kycid]')){ KYC.id = true; rerender(true); return; }
    if (tg.closest('[data-kycparent]')){ KYC.parent = true; rerender(true); return; }
    const bk = tg.closest('[data-kycbank]');
    if (bk){ KYC.bank = bk.dataset.kycbank; rerender(true); return; }
    const aq = tg.closest('[data-alq]');
    if (aq){ const a = aq.dataset.where === 'kyc' ? (KYC.suitA || (KYC.suitA = {})) : ALLOC_A; a[aq.dataset.alq] = +aq.dataset.v;
      if (aq.dataset.where === 'kyc') KYC.suit = allocLevel(a); rerender(true); return; }
    const pk = tg.closest('[data-pin]');
    if (pk){ pinPress(pk.dataset.pin); const w = document.getElementById('pinwrap'); if (w) w.innerHTML = pinPadHTML(); return; }
    if (tg.closest('[data-pinlock]')){ PIN.mode = 'unlock'; PIN.msg = ''; const w = document.getElementById('pinwrap'); if (w) w.innerHTML = pinPadHTML(); return; }
    if (tg.closest('[data-pinreset]')){ pinReset(); const w = document.getElementById('pinwrap'); if (w) w.innerHTML = pinPadHTML(); return; }
  });
  document.addEventListener('change', e => {
    const c = e.target && e.target.dataset && e.target.dataset.kycc; if (!c) return;
    KYC.consent[c] = e.target.checked;
    const b = document.querySelector('[data-kycgo]:not(.ghostbtn)'); if (b && state.kycS === 0) b.disabled = !kycDone('consent');
  });
}

var AC_TH = {
  'ac.title':'เปิดบัญชีเดียว ใช้ได้ทั้งหุ้นและกองทุน', 'ac.chip':'จำลอง', 'ac.stepN':'ขั้น {i} / {n}', 'ac.back':'ย้อนกลับ', 'ac.next':'ถัดไป',
  'ac.s.consent':'ขอความยินยอม PDPA', 'ac.s.id':'ยืนยันตัวตน', 'ac.s.parent':'ผู้ปกครองยินยอม', 'ac.s.screen':'เช็ครายชื่อเฝ้าระวัง', 'ac.s.cdd':'รู้จักลูกค้า (CDD)', 'ac.s.suit':'ประเมินความเสี่ยงที่รับได้', 'ac.s.bank':'ผูกบัญชีธนาคาร', 'ac.s.done':'เปิดบัญชี',
  'ac.introT':'ไม่ต้องเลือกว่าจะเปิดบัญชีหุ้นหรือกองทุน', 'ac.introD':'ยืนยันตัวตนครั้งเดียว ทำแบบประเมินครั้งเดียว ผูกบัญชีธนาคารครั้งเดียว ได้ทั้งบัญชีหุ้นและบัญชีกองทุนภายใต้ลูกค้าคนเดียวกัน ใช้เวลาราว 10 นาที',
  'ac.consentT':'ขอความยินยอมก่อนเก็บข้อมูล', 'ac.consentD':'แยกเป็นสองข้อ ข้อแรกจำเป็นต่อการเปิดบัญชีตามกฎหมาย ข้อสองเลือกได้ ไม่ติ๊กก็เปิดบัญชีได้',
  'ac.cReq':'จำเป็น:', 'ac.cReqSub':'ใช้ข้อมูลเพื่อยืนยันตัวตน ตรวจสอบตามกฎหมายป้องกันการฟอกเงิน และให้บริการบัญชี',
  'ac.cMkt':'ไม่บังคับ:', 'ac.cMktSub':'รับข่าวสารและข้อเสนอทางการตลาด',
  'ac.consentNote':'ถอนความยินยอมข้อที่ไม่บังคับได้ทุกเมื่อในหน้าโปรไฟล์ ดูประกาศความเป็นส่วนตัวฉบับร่างในเอกสารประกอบ',
  'ac.ageQ':'อายุเท่าไหร่', 'ac.ageD':'ถ้าต่ำกว่า 20 ปี จะมีขั้นผู้ปกครองยินยอมเพิ่ม',
  'ac.paT':'ให้ผู้ปกครองยินยอม', 'ac.paD':'อายุต่ำกว่า 20 ปียังเป็นผู้เยาว์ตามกฎหมาย จึงต้องให้พ่อแม่หรือผู้ปกครองยินยอมก่อนเปิดบัญชี',
  'ac.pa.id':'1. ผู้ปกครองยืนยันตัวตน', 'ac.pa.idSub':'ใช้บัตรประชาชนของผู้ปกครอง',
  'ac.pa.rel':'2. แสดงความสัมพันธ์', 'ac.pa.relSub':'ใช้ทะเบียนบ้านหรือเอกสารที่แสดงว่าเป็นผู้ปกครอง',
  'ac.pa.ok':'3. ผู้ปกครองให้ความยินยอม', 'ac.pa.okSub':'อ่านเงื่อนไขและความเสี่ยง แล้วเซ็นหนังสือยินยอม',
  'ac.paBtn':'จำลองการยินยอมของผู้ปกครอง', 'ac.paOk':'ผู้ปกครองยินยอมแล้ว (จำลอง)', 'ac.paNote':'เดโมนี้ไม่ขอชื่อ เลขบัตร หรือเอกสารของผู้ปกครอง เอกสารจริงเป็นไปตามที่บริษัทหลักทรัพย์กำหนด',
  'ac.idT':'ยืนยันว่าเป็นคุณจริง', 'ac.idD':'มี 3 ขั้น ใช้เวลาไม่ถึง 2 นาที เพื่อกันคนอื่นแอบเปิดบัญชีในชื่อคุณ',
  'ac.id.dopa':'1. เช็คบัตรประชาชน', 'ac.id.dopaSub':'ระบบถามกรมการปกครองว่าบัตรยังใช้ได้ และชื่อตรงกับบัตร',
  'ac.id.live':'2. ถ่ายวิดีโอหน้าสั้น ๆ', 'ac.id.liveSub':'หันหน้าหรือกะพริบตาตามที่บอก ให้รู้ว่าเป็นคนจริง ไม่ใช่รูปถ่าย',
  'ac.id.face':'3. เทียบหน้ากับรูปบนบัตร', 'ac.id.faceSub':'ให้แน่ใจว่าคนในวิดีโอคือเจ้าของบัตร',
  'ac.idBtn':'จำลองการยืนยันตัวตน', 'ac.idOk':'ยืนยันตัวตนผ่าน (จำลอง)', 'ac.idNote':'เดโมนี้ไม่ขอเลขบัตร ไม่เปิดกล้อง และไม่ถ่ายรูป',
  'ac.scT':'เช็คชื่อกับรายชื่อเฝ้าระวัง', 'ac.scD':'กฎหมายกันการฟอกเงินให้บริษัทเช็คทุกคนก่อนเปิดบัญชี ระบบเช็คเอง คุณไม่ต้องทำอะไร ถ้าชื่อคล้ายกัน เจ้าหน้าที่จะดูซ้ำอีกครั้ง',
  'ac.sc.sanction':'รายชื่อคนที่ห้ามทำธุรกรรม', 'ac.sc.sanctionSub':'เช่น รายชื่อที่ ปปง. หรือ UN ประกาศ · ไม่พบชื่อคุณ',
  'ac.sc.pep':'นักการเมืองหรือข้าราชการระดับสูง', 'ac.sc.pepSub':'ไม่ใช่ (ถ้าใช่ ยังเปิดบัญชีได้ แต่ต้องส่งข้อมูลเพิ่มและรออนุมัติ)',
  'ac.sc.media':'ข่าวเรื่องโกงหรือทำผิดกฎหมาย', 'ac.sc.mediaSub':'ไม่พบข่าวที่เกี่ยวกับคุณ',
  'ac.scNote':'ในเดโมนี้ผลทุกข้อเป็นตัวอย่าง ไม่ได้เช็คชื่อจริง',
  'ac.cddT':'บอกเราเกี่ยวกับตัวคุณ', 'ac.cddD':'ใช้ประเมินความเสี่ยงด้านการฟอกเงิน ตามหลักรู้จักลูกค้า (CDD) เลือกจากตัวเลือก ไม่ต้องพิมพ์ข้อมูลส่วนตัว',
  'ac.q.job':'อาชีพ', 'ac.q.src':'เงินที่จะลงทุนมาจากไหน', 'ac.q.inc':'รายได้ต่อเดือน', 'ac.q.ubo':'ใครเป็นเจ้าของเงินที่ใช้ลงทุนจริง',
  'ac.o.job.student':'นักศึกษา', 'ac.o.job.employee':'พนักงานประจำ', 'ac.o.job.freelance':'ฟรีแลนซ์', 'ac.o.job.business':'เจ้าของกิจการ', 'ac.o.job.pep':'นักการเมือง / ข้าราชการระดับสูง',
  'ac.o.src.salary':'เงินเดือน', 'ac.o.src.parents':'ผู้ปกครองให้', 'ac.o.src.business':'รายได้จากกิจการ', 'ac.o.src.other':'อื่น ๆ',
  'ac.o.inc.lt15':'ต่ำกว่า 15,000', 'ac.o.inc.15to50':'15,000–50,000', 'ac.o.inc.50to100':'50,000–100,000', 'ac.o.inc.gt100':'มากกว่า 100,000',
  'ac.o.ubo.self':'ตัวฉันเอง', 'ac.o.ubo.other':'คนอื่น',
  'ac.risk.low':'ความเสี่ยงลูกค้า: ต่ำ', 'ac.risk.medium':'ความเสี่ยงลูกค้า: ปานกลาง', 'ac.risk.high':'ความเสี่ยงลูกค้า: สูง',
  'ac.riskD.low':'เปิดบัญชีได้ตามขั้นตอนปกติ เจ้าหน้าที่ KYC อนุมัติ',
  'ac.riskD.medium':'เปิดบัญชีได้ เจ้าหน้าที่ KYC อนุมัติ และทบทวนข้อมูลถี่ขึ้น',
  'ac.riskD.high':'ต้องส่งเอกสารเพิ่ม (EDD) เช่น ที่มาของเงิน และผู้บริหารอาวุโสต้องอนุมัติก่อนเปิดบัญชี บัญชีต้องเป็นของผู้ใช้เงินจริงเท่านั้น',
  'ac.suitT':'ประเมินความเสี่ยงที่รับได้', 'ac.suitD':'ผลนี้ใช้ร่วมกันทั้งหุ้นและกองทุน และใช้แนะนำสัดส่วนพอร์ตพื้นฐาน (ฉบับย่อเพื่อการเรียนรู้ ของจริงใช้แบบประเมินตามเกณฑ์ ก.ล.ต.)',
  'ac.bankT':'ผูกบัญชีธนาคารชื่อตัวเอง', 'ac.bankD':'ใช้ฝากถอนทั้งบัญชีหุ้นและกองทุน ต้องเป็นบัญชีชื่อเดียวกับผู้เปิดบัญชีเท่านั้น',
  'ac.bank.kbank':'กสิกรไทย', 'ac.bank.scb':'ไทยพาณิชย์', 'ac.bank.bbl':'กรุงเทพ', 'ac.bank.ktb':'กรุงไทย', 'ac.bank.bay':'กรุงศรี',
  'ac.bankOk':'ชื่อบัญชี {b} ตรงกับชื่อผู้เปิดบัญชี (จำลอง)', 'ac.bankNote':'ระบบจริงตรวจชื่อบัญชีกับธนาคาร เพื่อกันการใช้บัญชีคนอื่น (บัญชีม้า) เดโมนี้ไม่ขอเลขบัญชี',
  'ac.doneT':'เปิดบัญชีเรียบร้อย (จำลอง)', 'ac.pendT':'รอเอกสารเพิ่มและการอนุมัติ (จำลอง)',
  'ac.eddT':'ต้องตรวจเพิ่ม (EDD)', 'ac.eddD':'คำตอบบอกว่าความเสี่ยงสูง ระบบจริงจะขอเอกสารที่มาของเงิน ให้ Compliance สรุปความเห็น และผู้บริหารอาวุโสอนุมัติ ถ้าไม่ผ่านจะปฏิเสธคำขอ',
  'ac.demoNo':'เลขลูกค้าจำลอง', 'ac.subStock':'บัญชีหุ้น', 'ac.subStockSub':'แบบเงินสด (Cash Balance)', 'ac.subFund':'บัญชีกองทุน', 'ac.subFundSub':'ซื้อขายกองทุนรวม',
  'ac.shared':'ใช้ร่วมกัน: ยืนยันตัวตนครั้งเดียว ระดับความเสี่ยงที่รับได้ {lv} และบัญชีธนาคาร {b}',
  'ac.auditT':'บันทึกทุกขั้น (audit trail)',
  'ac.log.start':'เริ่มขอเปิดบัญชี', 'ac.log.consent':'ให้ความยินยอม PDPA ข้อที่จำเป็น', 'ac.log.id':'ยืนยันตัวตนผ่าน (บัตรประชาชน วิดีโอหน้า เทียบหน้ากับบัตร)',
  'ac.log.parent':'ผู้ปกครองให้ความยินยอม', 'ac.log.screen':'เช็คชื่อกับรายชื่อเฝ้าระวัง ไม่พบชื่อ', 'ac.log.cdd':'บันทึกข้อมูลรู้จักลูกค้าและให้คะแนนความเสี่ยง', 'ac.log.suit':'ประเมินความเสี่ยงที่รับได้',
  'ac.log.bank':'ผูกบัญชีธนาคารชื่อตนเอง', 'ac.log.open':'เปิดบัญชีหุ้นและกองทุน', 'ac.log.edd':'ส่งต่อ EDD และรอผู้บริหารอนุมัติ',
  'ac.monitor':'หลังเปิดบัญชี ระบบติดตามธุรกรรมและทบทวนข้อมูลลูกค้าตามรอบ ลูกค้าความเสี่ยงสูงทบทวนถี่กว่า ถ้าพบธุรกรรมน่าสงสัยจะรายงาน ปปง.',
  'ac.toSecure':'ตั้งค่าความปลอดภัยต่อ', 'ac.toAlloc':'ดูสัดส่วนพอร์ตพื้นฐาน',
  'ac.disc':'เดโมขั้นตอนเท่านั้น ไม่เก็บ ไม่บันทึก และไม่ส่งข้อมูลใด ๆ ออกจากหน้านี้ มีแค่ช่วงอายุที่จำไว้ในเครื่องนี้ ขั้นตอนจริงเป็นไปตามที่บริษัทหลักทรัพย์และ ก.ล.ต. กำหนด',
  'ac.secT':'ความปลอดภัยการเข้าสู่ระบบ', 'ac.secD':'ลองตั้ง PIN 6 หลัก แล้วล็อกและปลดล็อก PIN ที่เดาง่ายจะไม่ผ่าน ใส่ผิด 5 ครั้งระบบล็อก',
  'ac.pin.set':'ตั้ง PIN 6 หลัก', 'ac.pin.confirm':'ใส่ PIN อีกครั้ง', 'ac.pin.unlock':'ใส่ PIN เพื่อปลดล็อก', 'ac.pin.locked':'ล็อกชั่วคราว', 'ac.pin.ready':'พร้อมใช้งาน',
  'ac.pinMsg.weak.len':'ต้องเป็นตัวเลข 6 หลัก', 'ac.pinMsg.weak.common':'PIN นี้คนใช้กันเยอะ เดาง่าย ลองชุดอื่น', 'ac.pinMsg.weak.seq':'ตัวเลขเรียงกัน เดาง่าย ลองชุดอื่น', 'ac.pinMsg.weak.repeat':'ตัวเลขซ้ำเป็นชุด เดาง่าย ลองชุดอื่น',
  'ac.pinMsg.mismatch':'สองครั้งไม่ตรงกัน เริ่มตั้งใหม่', 'ac.pinMsg.saved':'ตั้ง PIN แล้ว ลองกดล็อกแอป', 'ac.pinMsg.unlocked':'PIN ถูกต้อง',
  'ac.pinMsg.wrong':'PIN ไม่ถูกต้อง ลองได้อีก {n} ครั้ง', 'ac.pinMsg.locked':'ใส่ผิด 5 ครั้ง ล็อก 30 วินาที (ระบบจริงต้องยืนยันตัวตนด้วย OTP ก่อนตั้ง PIN ใหม่)',
  'ac.pinLock':'ล็อกแอป', 'ac.pinReset':'ตั้ง PIN ใหม่', 'ac.pinDel':'ลบ', 'ac.pinDots':'ใส่แล้ว {n} จาก 6 หลัก',
  'ac.pinNote':'PIN ในเดโมอยู่ในหน้านี้เท่านั้น ไม่บันทึกและไม่ส่งไปไหน ปิดหน้าแล้วหายไป',
  'ac.realT':'แอปจริงจะทำเพิ่ม',
  'ac.real':'ผูกเครื่อง: เข้าจากมือถือเครื่องใหม่ต้องยืนยัน OTP และยืนยันตัวตนอีกครั้ง|PIN และสแกนนิ้ว/ใบหน้าใช้ระบบความปลอดภัยของมือถือ แอปไม่เก็บ PIN เป็นข้อความ|ล็อกเองเมื่อไม่ได้ใช้ 5 นาที และหมดเวลาเข้าสู่ระบบที่ฝั่งเซิร์ฟเวอร์|แจ้งเตือนทุกครั้งที่มีการเข้าสู่ระบบจากเครื่องใหม่ และดูรายการเครื่องที่ผูกไว้ได้|ไม่ส่งลิงก์ใน SMS หรืออีเมล เพื่อกันมิจฉาชีพปลอมข้อความ|ยืนยันซ้ำก่อนถอนเงินหรือเปลี่ยนบัญชีธนาคาร',
  'ac.webT':'เว็บเดโมนี้ป้องกันอะไรแล้ว',
  'ac.web':'ไม่มี API key ในหน้าเว็บ key อยู่ใน Cloudflare Worker เท่านั้น|Worker ตอบเฉพาะเว็บของทีม และจำกัดจำนวนคำขอต่อนาที|ตั้ง Content Security Policy หน้าเว็บโหลดสคริปต์และส่งข้อมูลได้เฉพาะปลายทางที่อนุญาต|ข้อมูลพอร์ตจำลองเก็บในเครื่องผู้ใช้เท่านั้น',
  'al.title':'จัดพอร์ตพื้นฐาน', 'al.chip':'เพื่อการเรียนรู้',
  'al.intro':'ตอบ 4 ข้อ แอปบอกระดับความเสี่ยงที่รับได้ และตัวอย่างสัดส่วนหุ้น ตราสารหนี้ และทอง ที่ตำราการเงินใช้กัน',
  'al.q.h':'เงินก้อนนี้ไม่ต้องใช้อีกนานแค่ไหน', 'al.o.h1':'ไม่ถึง 1 ปี', 'al.o.h2':'1–3 ปี', 'al.o.h3':'3–5 ปี', 'al.o.h4':'มากกว่า 5 ปี',
  'al.q.drop':'ถ้าพอร์ตลดลง 20% ใน 1 เดือน คุณจะ', 'al.o.drop1':'ขายทั้งหมด', 'al.o.drop2':'ขายบางส่วน', 'al.o.drop3':'ถือไว้เฉย ๆ', 'al.o.drop4':'ซื้อเพิ่ม',
  'al.q.emerg':'มีเงินสำรองฉุกเฉินแยกไว้แล้วไหม', 'al.o.emerg1':'ยังไม่มี', 'al.o.emerg2':'ไม่ถึง 3 เดือน', 'al.o.emerg3':'3–6 เดือน', 'al.o.emerg4':'มากกว่า 6 เดือน',
  'al.q.exp':'เคยลงทุนอะไรมาแล้ว', 'al.o.exp1':'ยังไม่เคย', 'al.o.exp2':'เงินฝาก สลากออมทรัพย์', 'al.o.exp3':'กองทุนรวม', 'al.o.exp4':'หุ้น',
  'al.level':'ระดับ {n} จาก 4', 'al.lv1':'เน้นเงินต้นปลอดภัย', 'al.lv2':'ปานกลางค่อนข้างต่ำ', 'al.lv3':'ปานกลางค่อนข้างสูง', 'al.lv4':'รับความผันผวนได้สูง',
  'al.planT':'ตัวอย่างสัดส่วนสำหรับระดับ {n}', 'al.k.stock':'หุ้นและกองหุ้น', 'al.k.bond':'ตราสารหนี้และกองตราสารหนี้', 'al.k.gold':'ทอง',
  'al.nowT':'พอร์ตจำลองของคุณตอนนี้', 'al.nowNone':'ยังไม่มีการซื้อในพอร์ตจำลอง ลองซื้อแล้วกลับมาเทียบ',
  'al.gapOk':'ใกล้เคียงตัวอย่างแล้ว', 'al.gapMore':'{k} มากกว่าตัวอย่างราว {p}%', 'al.gapLess':'{k} น้อยกว่าตัวอย่างราว {p}%',
  'al.emergT':'ก่อนลงทุน:', 'al.emergD':'แยกเงินสำรองฉุกเฉิน 3–6 เท่าของค่าใช้จ่ายต่อเดือนไว้ในบัญชีออมทรัพย์ก่อน ถ้ายังไม่มี แอปจะไม่ให้ระดับเกิน 2',
  'al.exT':'ตัวอย่างในแอปที่อยู่ในแต่ละกลุ่ม', 'al.goldBtn':'ทองคำ', 'al.goldSub':'ซื้อจำลองได้',
  'al.exNote':'แสดงให้เห็นว่ากลุ่มไหนมีอะไร ไม่ใช่คำแนะนำให้ซื้อกองใดกองหนึ่ง',
  'al.entry':'จัดพอร์ตพื้นฐาน: หุ้น ตราสารหนี้ ทอง ควรมีเท่าไร', 'al.entrySub':'ตอบ 4 ข้อ แล้วเทียบกับพอร์ตจำลองของคุณ',
  'al.disc':'สัดส่วนเป็นช่วงจากตำราการเงินทั่วไปเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุนส่วนบุคคล ถ้าต้องการคำแนะนำ ปรึกษาผู้แนะนำการลงทุน (IC)',
  'pt.oTry':'ลองเปิดบัญชีเดียวแบบจำลอง', 'pt.oTrySub':'ดูทุกขั้นตั้งแต่ยินยอม PDPA จนได้บัญชีหุ้นและกองทุนในบัญชีเดียว ไม่ต้องใช้ข้อมูลจริง',
};
var AC_EN = {
  'ac.title':'One account for stocks and funds', 'ac.chip':'Demo', 'ac.stepN':'Step {i} / {n}', 'ac.back':'Back', 'ac.next':'Next',
  'ac.s.consent':'PDPA consent', 'ac.s.id':'Prove who you are', 'ac.s.parent':'Parent consent', 'ac.s.screen':'Watch-list check', 'ac.s.cdd':'Know your customer (CDD)', 'ac.s.suit':'Risk you can take', 'ac.s.bank':'Link a bank account', 'ac.s.done':'Open the account',
  'ac.introT':'No need to choose a stock or a fund account', 'ac.introD':'Prove who you are once, take one risk test, link one bank account, and get both a stock account and a fund account under the same customer. About 10 minutes.',
  'ac.consentT':'Consent before we collect data', 'ac.consentD':'Two separate boxes. The first is needed by law to open an account. The second is optional; you can open the account without it.',
  'ac.cReq':'Required:', 'ac.cReqSub':'use my data to verify my identity, run anti-money-laundering checks and run the account',
  'ac.cMkt':'Optional:', 'ac.cMktSub':'send me news and marketing offers',
  'ac.consentNote':'You can withdraw the optional consent any time in your profile. See the draft privacy notice in the documents.',
  'ac.ageQ':'How old are you?', 'ac.ageD':'Under 20 adds a parent consent step.',
  'ac.paT':'Ask a parent to agree', 'ac.paD':'Under 20 is still a minor in Thai law, so a parent or guardian has to agree before the account is opened.',
  'ac.pa.id':'1. The parent proves who they are', 'ac.pa.idSub':'With the parent\'s ID card',
  'ac.pa.rel':'2. Show the relationship', 'ac.pa.relSub':'House registration or a document that shows guardianship',
  'ac.pa.ok':'3. The parent agrees', 'ac.pa.okSub':'Reads the terms and risks, then signs the consent form',
  'ac.paBtn':'Simulate the parent\'s consent', 'ac.paOk':'Parent agreed (demo)', 'ac.paNote':'This demo asks for no name, ID number or document of the parent. The real documents follow the securities company.',
  'ac.idT':'Show it is really you', 'ac.idD':'Three steps, under 2 minutes, so nobody else can open an account in your name.',
  'ac.id.dopa':'1. Check your ID card', 'ac.id.dopaSub':'The system asks the Department of Provincial Administration that the card is valid and the name matches',
  'ac.id.live':'2. A short face video', 'ac.id.liveSub':'Turn or blink when asked, so it knows you are a real person, not a photo',
  'ac.id.face':'3. Match your face to the card photo', 'ac.id.faceSub':'Makes sure the person in the video owns the card',
  'ac.idBtn':'Simulate the identity check', 'ac.idOk':'Identity confirmed (demo)', 'ac.idNote':'This demo asks for no ID number, opens no camera and takes no photo.',
  'ac.scT':'Name check against watch lists', 'ac.scD':'Money-laundering law says every customer is checked before an account opens. It runs by itself; nothing for you to do. If a name looks similar, a staff member checks again.',
  'ac.sc.sanction':'People banned from transactions', 'ac.sc.sanctionSub':'For example lists from AMLO or the UN · your name is not on them',
  'ac.sc.pep':'Politician or senior official', 'ac.sc.pepSub':'No (if yes, you can still open an account, with extra details and approval)',
  'ac.sc.media':'News about fraud or crime', 'ac.sc.mediaSub':'No news about you found',
  'ac.scNote':'In this demo every result is an example; no real names are checked.',
  'ac.cddT':'Tell us about you', 'ac.cddD':'Used to rate money-laundering risk (know your customer). Pick from the options; no personal details to type.',
  'ac.q.job':'Job', 'ac.q.src':'Where the money comes from', 'ac.q.inc':'Monthly income', 'ac.q.ubo':'Who really owns the money you invest',
  'ac.o.job.student':'Student', 'ac.o.job.employee':'Employee', 'ac.o.job.freelance':'Freelancer', 'ac.o.job.business':'Business owner', 'ac.o.job.pep':'Politician / senior official',
  'ac.o.src.salary':'Salary', 'ac.o.src.parents':'From parents', 'ac.o.src.business':'Business income', 'ac.o.src.other':'Other',
  'ac.o.inc.lt15':'Under 15,000', 'ac.o.inc.15to50':'15,000–50,000', 'ac.o.inc.50to100':'50,000–100,000', 'ac.o.inc.gt100':'Over 100,000',
  'ac.o.ubo.self':'Me', 'ac.o.ubo.other':'Someone else',
  'ac.risk.low':'Customer risk: low', 'ac.risk.medium':'Customer risk: medium', 'ac.risk.high':'Customer risk: high',
  'ac.riskD.low':'Normal process; a KYC officer approves.',
  'ac.riskD.medium':'Can open; a KYC officer approves and the details are reviewed more often.',
  'ac.riskD.high':'Extra documents needed (EDD), such as where the money comes from, and a senior manager must approve. The account must belong to the person whose money it is.',
  'ac.suitT':'How much risk you can take', 'ac.suitD':'One result for both stocks and funds, also used for the basic portfolio mix (a short learning version; the real one follows the SEC test).',
  'ac.bankT':'Link a bank account in your own name', 'ac.bankD':'Used to pay in and out for both the stock and fund accounts. It must be in the same name as the account holder.',
  'ac.bank.kbank':'Kasikorn', 'ac.bank.scb':'SCB', 'ac.bank.bbl':'Bangkok Bank', 'ac.bank.ktb':'Krungthai', 'ac.bank.bay':'Krungsri',
  'ac.bankOk':'The {b} account name matches the account holder (demo)', 'ac.bankNote':'The real system checks the account name with the bank, to stop people using someone else\'s account (mule accounts). This demo asks for no account number.',
  'ac.doneT':'Account opened (demo)', 'ac.pendT':'Waiting for documents and approval (demo)',
  'ac.eddT':'Extra checks needed (EDD)', 'ac.eddD':'Your answers put the risk high. The real system asks for proof of where the money comes from, compliance writes an opinion, and a senior manager approves. If not, the request is turned down.',
  'ac.demoNo':'Demo customer number', 'ac.subStock':'Stock account', 'ac.subStockSub':'Cash balance', 'ac.subFund':'Fund account', 'ac.subFundSub':'Mutual funds',
  'ac.shared':'Shared: one identity check, risk level {lv}, and bank account {b}',
  'ac.auditT':'Every step is logged (audit trail)',
  'ac.log.start':'Started the request', 'ac.log.consent':'Gave the required PDPA consent', 'ac.log.id':'Identity confirmed (ID card, face video, face match)',
  'ac.log.parent':'Parent or guardian agreed', 'ac.log.screen':'Watch-list name check: no match', 'ac.log.cdd':'Saved customer profile and risk score', 'ac.log.suit':'Took the risk test',
  'ac.log.bank':'Linked a bank account in own name', 'ac.log.open':'Opened the stock and fund accounts', 'ac.log.edd':'Sent to EDD, waiting for senior approval',
  'ac.monitor':'After opening, the system watches transactions and reviews customer details on a cycle, more often for high-risk customers. Suspicious transactions are reported to AMLO.',
  'ac.toSecure':'Set up security next', 'ac.toAlloc':'See a basic portfolio mix',
  'ac.disc':'A walk-through only. Nothing is collected, saved or sent from this page, except your age band, which stays on this device. The real steps follow the securities company and the SEC.',
  'ac.secT':'Login security', 'ac.secD':'Try setting a 6-digit PIN, then lock and unlock. Easy-to-guess PINs are refused. Five wrong tries lock it.',
  'ac.pin.set':'Set a 6-digit PIN', 'ac.pin.confirm':'Enter the PIN again', 'ac.pin.unlock':'Enter your PIN to unlock', 'ac.pin.locked':'Locked for now', 'ac.pin.ready':'Ready',
  'ac.pinMsg.weak.len':'Use 6 digits', 'ac.pinMsg.weak.common':'Too common and easy to guess. Try another', 'ac.pinMsg.weak.seq':'Digits in a row are easy to guess. Try another', 'ac.pinMsg.weak.repeat':'A repeating pattern is easy to guess. Try another',
  'ac.pinMsg.mismatch':'The two did not match. Start again', 'ac.pinMsg.saved':'PIN set. Try locking the app', 'ac.pinMsg.unlocked':'Correct PIN',
  'ac.pinMsg.wrong':'Wrong PIN. {n} tries left', 'ac.pinMsg.locked':'5 wrong tries: locked for 30 seconds (the real app asks for an OTP before a new PIN)',
  'ac.pinLock':'Lock the app', 'ac.pinReset':'Set a new PIN', 'ac.pinDel':'Delete', 'ac.pinDots':'{n} of 6 digits entered',
  'ac.pinNote':'The demo PIN stays on this page only. It is not saved or sent, and it is gone when you close the page.',
  'ac.realT':'What the real app adds',
  'ac.real':'Device binding: a new phone needs an OTP and a fresh identity check|PIN and fingerprint/face use the phone\'s own security; the app never stores the PIN as text|Locks itself after 5 idle minutes, and sessions also expire on the server|An alert for every login from a new device, and a list of linked devices|No links in SMS or email, so scam messages stand out|Confirm again before a withdrawal or a bank account change',
  'ac.webT':'What this demo site already protects',
  'ac.web':'No API key in the page; keys live only in the Cloudflare Worker|The Worker answers only the team\'s site and limits requests per minute|A Content Security Policy: the page loads scripts and sends data only to allowed places|Demo portfolio data stays on the user\'s device',
  'al.title':'Basic portfolio mix', 'al.chip':'For learning',
  'al.intro':'Answer 4 questions. The app shows the risk level you can take and a textbook mix of stocks, bonds and gold.',
  'al.q.h':'When will you need this money?', 'al.o.h1':'Within 1 year', 'al.o.h2':'1–3 years', 'al.o.h3':'3–5 years', 'al.o.h4':'More than 5 years',
  'al.q.drop':'If your portfolio fell 20% in a month, you would', 'al.o.drop1':'Sell everything', 'al.o.drop2':'Sell some', 'al.o.drop3':'Hold', 'al.o.drop4':'Buy more',
  'al.q.emerg':'Do you have an emergency fund set aside?', 'al.o.emerg1':'Not yet', 'al.o.emerg2':'Under 3 months', 'al.o.emerg3':'3–6 months', 'al.o.emerg4':'Over 6 months',
  'al.q.exp':'What have you invested in before?', 'al.o.exp1':'Nothing yet', 'al.o.exp2':'Deposits, savings lottery', 'al.o.exp3':'Mutual funds', 'al.o.exp4':'Stocks',
  'al.level':'Level {n} of 4', 'al.lv1':'Keep the money safe', 'al.lv2':'Moderately low', 'al.lv3':'Moderately high', 'al.lv4':'Can take big swings',
  'al.planT':'Sample mix for level {n}', 'al.k.stock':'Stocks and stock funds', 'al.k.bond':'Bonds and bond funds', 'al.k.gold':'Gold',
  'al.nowT':'Your demo portfolio now', 'al.nowNone':'No demo buys yet. Buy something, then come back to compare.',
  'al.gapOk':'Close to the sample', 'al.gapMore':'{k} about {p}% above the sample', 'al.gapLess':'{k} about {p}% below the sample',
  'al.emergT':'Before investing:', 'al.emergD':'Keep an emergency fund of 3–6 months of spending in a savings account first. Without one, the app keeps you at level 2 or lower.',
  'al.exT':'Examples in the app for each group', 'al.goldBtn':'Gold', 'al.goldSub':'Demo buy',
  'al.exNote':'Shows what sits in each group. Not a recommendation to buy any fund.',
  'al.entry':'Basic mix: how much in stocks, bonds and gold?', 'al.entrySub':'Answer 4 questions, then compare with your demo portfolio',
  'al.disc':'Ranges from general finance textbooks, for learning. Not personal investment advice. For advice, talk to an investment consultant (IC).',
  'pt.oTry':'Try opening one account (demo)', 'pt.oTrySub':'Every step from PDPA consent to a stock and fund account in one, with no real data',
};
if (typeof I18N !== 'undefined'){ Object.assign(I18N.th, AC_TH); Object.assign(I18N.en, AC_EN); }
