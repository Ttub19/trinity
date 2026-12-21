/* ================= profile ================= */
const IC = {
  person:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="7.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 18.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  plus:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  out:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clock:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 6v4.4l3 1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  bank:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8l7-4.5L17 8M5 9v6M8.3 9v6M11.7 9v6M15 9v6M2.5 17h15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6l2.2 4.7 5.1.7-3.7 3.6.9 5.1L10 14.2l-4.5 2.4.9-5.1L2.7 8l5.1-.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  target:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  moon:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 11.5A6.5 6.5 0 018.5 3.5a6.5 6.5 0 108 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  bell:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 14V9a5 5 0 0110 0v5l1.5 2h-13zM8 18h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 9V6.5a3 3 0 016 0V9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  phone:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  chat:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5A2.5 2.5 0 015.5 3h9A2.5 2.5 0 0117 5.5v6a2.5 2.5 0 01-2.5 2.5H9l-4 3v-3a2.5 2.5 0 01-2-2.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  info:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9v5M10 6.2v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  audit:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5l6 2.3v4.6c0 3.9-2.6 6.9-6 8.1-3.4-1.2-6-4.2-6-8.1V4.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.2 10.2l2 2 3.8-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pie:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3a7 7 0 107 7h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.5 2.6A7 7 0 0117.4 7.5H12.5z" fill="currentColor"/></svg>',
  note:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3h7l3 3v11H5z M8 9h4M8 12h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  quiz:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8a2 2 0 113 1.7c-.7.4-1 .9-1 1.6M10 14v.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  reset:'<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 101.8-4.3M4 3.5v3.2h3.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
IC.receipt = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M5 2.8h12v16.4l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 7.5h6M8 11h6M8 14.5h3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* round icon-only buttons (the word stays as the accessible name and tooltip), used for money actions across the app */
// cap: the short word shown under the icon (css/account2.css .icobtn::after); defaults to the label
const iconBtn = (cls, attrs, svg, label, cap) => `<button type="button" class="${cls} icobtn" ${attrs} aria-label="${label}" title="${label}" data-cap="${cap || label}">${svg}</button>`;
/* top up, withdraw, list: "list" uses the bottom tab's receipt icon */
function wIconBtns(){
  return `<div class="wbtns wicons">${iconBtn('btn', 'data-pfgo="topup"', IC.plus, t('pf.topup'))}${iconBtn('ghost', 'data-pfgo="withdraw"', IC.out, t('pf.withdraw'))}${iconBtn('ghost', 'data-gotx', IC.receipt, t('pf.tx'))}</div>`;
}
const TOPUP_AMTS = [500, 1000, 2000, 5000];
/* Thai names stay here because 19-app writes TOPUP_WAYS[i][0] into the saved transaction; the screen shows t('pf.way' + i) */
const TOPUP_WAYS = [['พร้อมเพย์', 'โอนผ่านแอปธนาคาร'], ['บัตรเดบิต', 'ตัดผ่านบัตร'], ['โอนเข้าบัญชีโบรกเกอร์', 'โอนเงินด้วยตัวเอง']];
function mrow(ic, title, sub, right, attr){ return `<button type="button" class="mrow" ${attr}><span class="mic">${IC[ic]}</span><span class="mtx"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right || CHEV}</button>`; }
const WAY_IC = [
  '<svg width="22" height="22" viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13" y="3" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="3" y="13" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M13 13h2v2h-2zM17 13h2M13 17h2M17 17h2v2" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>',
  '<svg width="22" height="22" viewBox="0 0 22 22"><rect x="2.5" y="5" width="17" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 9h17M6 13.5h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3.5 9L11 4.5 18.5 9M5.5 10v6M9 10v6M13 10v6M16.5 10v6M3 18.5h16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'];
const topupLabel = v => v ? t('pf.topupBtn', {n:v.toLocaleString('en-US')}) : t('pf.enterAmt');
const wdLabel = v => v ? t('pf.wdBtn', {n:v.toLocaleString('en-US')}) : t('pf.enterAmt');
const wdMsg = (v, max) => max < 1 ? t('pf.wdNone') : !(v >= 1) ? t('pf.wdMin') : v > max ? t('pf.wdMax', {n:nf(max)}) : t('pf.wdOk');
const amtMsg = v => !(v >= 20) ? t('pf.amtMin') : v > 50000 ? t('pf.amtMax') : t('pf.amtOk');
function profileScreen(){
  const w = walletState(), pf = state.pf || 'main', prefs = getPrefs();
  const back = `<div class="topbar"><button class="back" type="button" data-pfback aria-label="${pf === 'main' ? t('pf.close') : t('pf.backPf')}"><svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><b class="pftitle">${t('pf.title.' + pf)}</b><span class="chip sim">${t('pf.demoAcct')}</span></div>`;
  if (pf === 'topup'){
    const amt = state.amt || 1000, way = state.way ?? 0, bad = !(amt >= 20 && amt <= 50000);
    return back + `<div class="pfwrap tuwrap">
      <div class="card"><div class="tuhead"><label for="amt"><b>${t('pf.topupAmt')}</b></label><span class="num">${t('pf.have', {n:nf(w.bal)})}</span></div>
        <div class="amtinput${bad ? ' bad' : ''}"><span>฿</span><input id="amt" type="number" inputmode="numeric" enterkeyhint="done" min="20" max="50000" step="1" value="${amt}" aria-describedby="amthint" ${bad ? 'aria-invalid="true"' : ''}></div>
        <div class="quick tuquick">${TOPUP_AMTS.map(a => `<button type="button" data-amt="${a}" aria-pressed="${amt === a}">${a.toLocaleString('en-US')}</button>`).join('')}</div>
        <p class="hintline" id="amthint" ${bad ? 'role="alert"' : ''}>${amtMsg(amt)}</p></div>
      <div class="card"><b>${t('pf.ways')}</b><div class="ways" role="radiogroup" aria-label="${t('pf.ways')}">${TOPUP_WAYS.map((x, i) => `<button type="button" class="way" role="radio" aria-checked="${way === i}" data-way="${i}"><span class="wic" aria-hidden="true">${WAY_IC[i]}</span><span><b>${t('pf.way' + i)}</b><small>${t('pf.waySub' + i)}</small></span><i></i></button>`).join('')}</div></div>
      <p class="disclaimer" style="padding:0;margin:0">${t('pf.topupNote')}</p>
      <div class="tubar"><div class="tusum"><span>${t('pf.afterTopup')}</span><b class="num" id="afterbal">฿ ${nf(w.bal + (bad ? 0 : amt))}</b></div>
        <button class="btn tubtn" type="button" id="dotopup" ${bad ? 'disabled' : ''}>${topupLabel(bad ? 0 : amt)}</button></div></div>`;
  }
  if (pf === 'withdraw'){
    /* simulated withdrawal to a linked bank account: whole baht, at least 1, at most what is available */
    const max = Math.floor(w.bal), amt = state.wamt ?? Math.min(1000, max), bad = !(amt >= 1 && amt <= max);
    return back + `<div class="pfwrap tuwrap">
      <div class="card"><div class="tuhead"><label for="wamt"><b>${t('pf.wdAmt')}</b></label><span class="num">${t('pf.canWd', {n:nf(max)})}</span></div>
        <div class="amtinput${bad ? ' bad' : ''}"><span>฿</span><input id="wamt" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="${max}" step="1" value="${amt}" aria-describedby="wamthint" ${bad ? 'aria-invalid="true"' : ''}></div>
        <div class="quick tuquick">${[500, 1000].filter(a => a <= max).map(a => `<button type="button" data-wamt="${a}" aria-pressed="${amt === a}">${a.toLocaleString('en-US')}</button>`).join('')}${max > 0 ? `<button type="button" data-wamt="${max}" aria-pressed="${amt === max}">${t('pf.all')}</button>` : ''}</div>
        <p class="hintline" id="wamthint" ${bad ? 'role="alert"' : ''}>${wdMsg(amt, max)}</p></div>
      <div class="card"><b>${t('pf.wdTo')}</b><div class="ways"><div class="way" aria-current="true"><span class="wic" aria-hidden="true">${IC.bank || ''}</span><span><b>${t('pf.bank')}</b><small>${t('pf.bankSub')}</small></span></div></div></div>
      <p class="disclaimer" style="padding:0;margin:0">${t('pf.wdNote')}</p>
      <div class="tubar"><div class="tusum"><span>${t('pf.afterWd')}</span><b class="num" id="wafter">฿ ${nf(w.bal - (bad ? 0 : amt))}</b></div>
        <button class="btn tubtn" type="button" id="dowd" ${bad ? 'disabled' : ''}>${wdLabel(bad ? 0 : amt)}</button></div></div>`;
  }
  if (pf === 'wddone'){
    const x = w.tx[0];
    return back + `<div class="pfwrap"><div class="card done"><svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--good-soft)"/><path d="M17 29l7.5 7.5L39 21" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h3>${t('pf.wdDone')}</h3><p class="num">− ฿ ${nf(x.a)} · ${esc(x.m)}</p><p class="num" style="margin:0">${t('pf.balNow', {n:nf(w.bal)})}</p>
      <button class="btn" type="button" data-pfgo="main">${t('pf.backPf')}</button><button class="textbtn" type="button" data-gotx>${t('pf.seeTx')}</button></div></div>`;
  }
  if (pf === 'done'){
    const x = w.tx[0];
    return back + `<div class="pfwrap"><div class="card done"><svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--good-soft)"/><path d="M17 29l7.5 7.5L39 21" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h3>${t('pf.topupDone')}</h3><p class="num">+ ฿ ${nf(x.a)} · ${esc(x.m)}</p><p class="num" style="margin:0">${t('pf.balNow', {n:nf(w.bal)})}</p>
      ${state.pfDirect && state.from && state.from !== 'profile' ? `<button class="btn" type="button" data-pfback>${t('pf.backPrev')}</button><button class="textbtn" type="button" data-pfgo="main">${t('pf.seePf')}</button>` : `<button class="btn" type="button" data-pfgo="main">${t('pf.backPf')}</button>`}<button class="textbtn" type="button" data-pfgo="topup">${t('pf.topupAgain')}</button></div></div>`;
  }
  if (pf === 'ailog') return back + auditPage();
  if (pf === 'history'){
    return back + `<div class="pfwrap">${w.tx.length ? `<div class="slist">${w.tx.map(x => `<div class="srow static txrow"><span class="sr-id"><b>${esc(x.m)}</b><span class="sub"><em>${fmtDL(x.d)}</em></span></span><span></span><span class="sr-px"><b class="num ${x.k === 'in' || x.k === 'sell' ? 'up' : 'down'}">${x.k === 'in' || x.k === 'sell' ? '+' : '−'}${nf(x.a)}</b> <small>THB</small></span><span></span></div>`).join('')}</div>` : `<div class="card"><p class="small" style="margin:0">${t('pf.noTx')}</p></div>`}
      <p class="disclaimer" style="padding:0;margin:0">${t('pf.txNote')}</p></div>`;
  }
  if (typeof acctMainHTML === 'function') return back + acctMainHTML();   /* บัญชีของฉัน: js/39-account.js */
  const th = getTheme(), thN = t('pf.theme.' + th);
  const pt = portTotals(), nAssets = pt.st.n + pt.fd.n + pt.gd.n;
  return back + `<div class="pfwrap">
    <div class="pfhead"><span class="av big" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 22 22"><circle cx="11" cy="7.5" r="3.6" fill="currentColor"/><path d="M3.8 19c.6-4 3.5-6 7.2-6s6.6 2 7.2 6" fill="currentColor"/></svg></span><div><h2>${t('pf.user')}</h2><div class="m">${t('pf.userSub')}</div>${quizPassed() ? `<span class="chip c-good" style="display:inline-block;margin-top:4px">${t('pf.quizBadge')}</span>` : ''}</div></div>
    <div class="wallet"><div class="m">${t('pf.cash')}</div><div class="bal num">฿ ${nf(w.bal)}</div>
      ${wIconBtns()}</div>
    <div class="pfstats"><button type="button" data-goport="all"><b class="num">${nAssets}</b><span>${t('pf.statAssets')}</span></button><button type="button" data-gotx><b class="num">${w.tx.length}</b><span>${t('pf.tx')}</span></button><button type="button" data-gofunds="watch"><b class="num">${state.watch.length + state.watchS.length}</b><span>${t('pf.statWatch')}</span></button></div>
    <div class="mgroup"><h3>${t('pf.gMoney')}</h3>
      ${mrow('pie', t('pf.myAssets'), t('pf.myAssetsSub'), '', 'data-goport="all"')}
      ${mrow('clock', t('pf.tx'), t('pf.txSub', {n:w.tx.length}), '', 'data-gotx')}
      ${mrow('bank', t('pf.bank'), t('pf.bankUse'), '', `data-todo="${esc(t('pf.todoBank'))}"`)}
      ${mrow('target', t('pf.budget'), t('pf.budgetSub'), `<span class="mval num">฿ ${nf(BUDGET, 0)}</span>`, `data-todo="${esc(t('pf.todoBudget'))}"`)}</div>
    <div class="mgroup"><h3>${t('pf.gInvest')}</h3>
      ${mrow('note', t('pf.why'), journal().length ? t('pf.whyN', {n:journal().length}) : t('pf.whySub'), '', 'data-gojournal')}
      ${mrow('quiz', t('pf.quiz'), quizPassed() ? t('pf.passed') : t('pf.quizSub'), quizPassed() ? `<span class="chip c-good">${t('pf.passed')}</span>` : '', quizPassed() ? `data-todo="${esc(t('pf.todoQuiz'))}"` : 'data-goquiz')}
      ${mrow('star', t('pf.watchS'), state.watchS.length ? state.watchS.map(i => IPOS[i].ticker).slice(0, 4).join(', ') : t('pf.watchSNone'), '', 'data-goto="home"')}
      ${mrow('star', t('pf.watchF'), state.watch.length ? state.watch.map(i => FUNDS[i].code).slice(0, 3).join(', ') + (state.watch.length > 3 ? ' +' + (state.watch.length - 3) : '') : t('pf.watchFNone'), '', 'data-gofunds="watch"')}</div>
    <div class="mgroup"><h3>${t('pf.gSettings')}</h3>
      <div class="mrow static"><span class="mic">${IC.moon}</span><span class="mtx"><b>${t('pf.themeTitle')}</b><small>${t('pf.themeNow', {v:thN})}</small></span></div>
      <div class="themeseg" role="radiogroup" aria-label="${t('pf.themeTitle')}">${['auto', 'light', 'dark'].map(k => `<button type="button" role="radio" aria-checked="${th === k}" data-theme-set="${k}">${t('pf.theme.' + k)}</button>`).join('')}</div>
      <div class="mrow static"><span class="mic">${IC.chat}</span><span class="mtx"><b>${t('pf.lang')}</b><small>${LANG === 'en' ? 'English' : 'ไทย'}</small></span></div>
      <div class="themeseg two" role="radiogroup" aria-label="ภาษา Language">${[['th', 'ไทย'], ['en', 'English']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${LANG === k}" data-lang="${k}" lang="${k}">${l}</button>`).join('')}</div>
      ${typeof ageBtns === 'function' ? `<div class="mrow static"><span class="mic">${IC.clock}</span><span class="mtx"><b>${t('ux.ageTitle')}</b><small>${t('ux.ageSub')}</small></span></div>${ageBtns()}` : ''}
      <div class="mrow static"><span class="mic">${IC.bell}</span><span class="mtx"><b>${t('pf.notify')}</b><small>${t('pf.notifySub')}</small></span><button type="button" class="switch" role="switch" aria-checked="${!!prefs.notify}" data-pref="notify" aria-label="${t('pf.notify')}"><i></i></button></div>
      ${mrow('lock', t('pf.pin'), t('pf.pinSub'), '', 'data-gosecure')}
      ${typeof pwaRowHTML === 'function' ? pwaRowHTML() : ''}</div>
    <div class="mgroup"><h3>${t('pf.gData')}</h3>${typeof dataSourceHTML === "function" ? dataSourceHTML() : ""}</div>
    <div class="mgroup"><h3>${t('pf.gHelp')}</h3>
      ${mrow('chat', t('pf.askAi'), t('pf.askAiSub'), '', 'data-askai')}
      ${mrow('person', t('pf.ic'), t('pf.icSub'), typeof EXT_SVG === 'string' ? `<span class="mval">${EXT_SVG}</span>` : '', `data-icweb aria-label="${esc(t('pf.icAria'))}"`)}
      ${mrow('audit', t('pf.aiLog'), t('pf.aiLogSub', {n:auditRead().rows.length}), '', 'data-pfgo="ailog"')}
      ${mrow('quiz', t('pf.howTo'), t('pf.howToSub'), '', 'data-tour')}
      ${mrow('info', t('pf.about'), '', '', 'data-about')}
      <div class="about-box" id="aboutbox" hidden><p>${t('pf.aboutText')}</p></div>
      ${mrow('reset', t('pf.reset'), t('pf.resetSub'), '', 'data-reset')}</div>
    <p class="disclaimer" style="padding:0;margin:14px 0 0">${t('pf.privacy')}</p></div>`;
}


