/* "บัญชีของฉัน" (the profile screen's main page, opened from the avatar). Sections:
   demo badge header, the 3-step path to a real account, money, risk + security + bank, my investing,
   one-line settings, documents, help, and reset demo data (tap twice: 19-app.js [data-reset]).
   Everything is demo data kept in this browser. Data helpers first (tests/account2.test.js). */
const ACCT_SEEN_KEY = 'trinity.seen.v1';
const DOC_URL = 'https://github.com/Ttub19/trinity/blob/main/docs/';

/* icon-only money buttons: the words stay as the accessible name and tooltip; "list" uses the bottom tab's receipt icon */
const AC_TX_SVG = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M5 2.8h12v16.4l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 7.5h6M8 11h6M8 14.5h3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* "last sign-in" for the demo: the previous visit on this device, shown in Thai time (UTC+7) */
function acctSeenText(prev, now){
  if (!prev || !Number.isFinite(prev) || prev > now) return '';
  const th = ms => new Date(ms + 7 * 36e5).toISOString();
  const a = th(prev), b = th(now), hm = a.slice(11, 16);
  if (a.slice(0, 10) === b.slice(0, 10)) return t('ac2.seenToday', {t:hm});
  if (a.slice(0, 10) === th(now - 864e5).slice(0, 10)) return t('ac2.seenYday', {t:hm});
  return t('ac2.seenOn', {d:fmtD(a.slice(0, 10)), t:hm});
}
let ACCT_PREV = 0;
(function acctSeen(){
  try {
    const raw = localStorage.getItem(ACCT_SEEN_KEY);
    ACCT_PREV = raw ? Number(raw) || 0 : 0;
    localStorage.setItem(ACCT_SEEN_KEY, String(Date.now()));
  } catch(e){ /* private mode: no last sign-in line */ }
})();

/* path to a real account: quiz -> 3 demo buys -> KYC (demo). Same rules as the home page path. */
function acctPath(quiz, buys){
  const n = Math.min(3, Math.max(0, buys | 0));
  const steps = [{k:'quiz', ok:!!quiz}, {k:'buy', ok:n >= 3, n}, {k:'kyc', ok:false}];
  const cur = steps.findIndex(s => !s.ok);
  return {steps, cur, done:steps.filter(s => s.ok).length};
}

const ACCT_DOCS = [['terms', 'terms.md'], ['privacy', 'privacy.md'], ['manual', 'manual.md']];

function acctMainHTML(){
  const w = walletState(), prefs = getPrefs(), th = getTheme();
  const pt = portTotals(), total = pt.inv + pt.cash, nAssets = pt.st.n + pt.fd.n + pt.gd.n;
  const p = acctPath(quizPassed(), buyCount());
  const lv = typeof allocLevel === 'function' ? allocLevel(ALLOC_A) : null;
  const pinOn = typeof PIN !== 'undefined' && !!PIN.set;
  const seen = acctSeenText(ACCT_PREV, Date.now());
  const stepCta = p.cur === 0 ? 'data-goquiz' : p.cur === 1 ? 'data-goto="home"' : 'data-gokyc';
  const seg = (attr, opts, cur, label) => `<span class="acseg" role="radiogroup" aria-label="${label}">${opts.map(([k, l, extra]) => `<button type="button" role="radio" aria-checked="${cur === k}" ${attr}="${k}"${extra || ''}>${l}</button>`).join('')}</span>`;
  const line = (ic, title, right) => `<div class="mrow static acline"><span class="mic">${IC[ic]}</span><span class="mtx"><b>${title}</b></span>${right}</div>`;
  return `<div class="pfwrap acwrap">
    <div class="achead"><span class="av big" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 22 22"><circle cx="11" cy="7.5" r="3.6" fill="currentColor"/><path d="M3.8 19c.6-4 3.5-6 7.2-6s6.6 2 7.2 6" fill="currentColor"/></svg></span>
      <div><h2>${t('pf.user')}</h2><div class="m">${t('pf.userSub')}</div>${quizPassed() ? `<div class="acbadges"><span class="chip c-good">${t('pf.quizBadge')}</span></div>` : ''}</div></div>

    <section class="acpath" aria-labelledby="acp-h">
      <div class="acp-top"><h3 id="acp-h">${t('ac2.path')}</h3><span class="num">${p.done} / 3</span></div>
      <ol class="acp-steps">${p.steps.map((s, i) => `<li class="${s.ok ? 'ok' : i === p.cur ? 'cur' : ''}"${i === p.cur ? ' aria-current="step"' : ''}><i aria-hidden="true">${s.ok ? '✓' : i + 1}</i><span><b>${t('ac2.step.' + s.k)}</b><small>${s.ok ? t('ac2.stepOk') : s.k === 'buy' ? t('path.buyN', {n:s.n}) : t('ac2.stepSub.' + s.k)}</small></span></li>`).join('')}</ol>
      ${p.cur >= 0 ? `<button type="button" class="btn acp-cta" ${stepCta}>${t('ac2.cta.' + p.steps[p.cur].k)}</button>` : ''}
      <p class="acp-note">${t('ac2.pathNote')}</p></section>

    <section class="acmoney" aria-label="${t('pf.gMoney')}">
      <div class="acm-row"><button type="button" data-goport="all"><small>${t('ac2.total')}</small><b class="num">฿${nf(total)}</b><span>${t('ac2.nAssets', {n:nAssets})}</span></button>
        <div><small>${t('pf.cash')}</small><b class="num">฿${nf(w.bal)}</b></div></div>
      <div class="wbtns wicons">${[['btn', 'data-pfgo="topup"', IC.plus, 'pf.topup'], ['ghost', 'data-pfgo="withdraw"', IC.out, 'pf.withdraw'], ['ghost', 'data-gotx', AC_TX_SVG, 'pf.tx']]
        .map(([c, a, svg, k]) => `<button type="button" class="${c}" ${a} aria-label="${t(k)}" title="${t(k)}">${svg}</button>`).join('')}</div></section>

    <div class="mgroup"><h3>${t('ac2.gSafe')}</h3>
      ${mrow('target', t('ac2.risk'), lv ? t('al.lv' + lv) : t('ac2.riskNone'), lv ? `<span class="chip">${t('ac2.riskLv', {n:lv})}</span>` : '', 'data-goalloc')}
      ${mrow('lock', t('pf.pin'), pinOn ? t('ac2.pinOn') : t('ac2.pinOff'), pinOn ? `<span class="chip c-good">${t('ac2.on')}</span>` : '', 'data-gosecure')}
      ${seen ? `<div class="mrow static"><span class="mic">${IC.clock}</span><span class="mtx"><b>${t('ac2.seen')}</b><small>${seen} · ${t('ac2.thisDevice')}</small></span></div>` : ''}
      ${mrow('bank', t('pf.bank'), t('ac2.bankNone'), '', `data-todo="${esc(t('pf.todoBank'))}"`)}
      ${typeof pwaRowHTML === 'function' ? pwaRowHTML() : ''}</div>

    <div class="mgroup"><h3>${t('pf.gInvest')}</h3>
      ${mrow('note', t('pf.why'), journal().length ? t('pf.whyN', {n:journal().length}) : t('pf.whySub'), '', 'data-gojournal')}
      ${mrow('star', t('pf.watchS'), state.watchS.length ? state.watchS.map(i => IPOS[i].ticker).slice(0, 4).join(', ') : t('pf.watchSNone'), '', 'data-goto="home"')}
      ${mrow('star', t('pf.watchF'), state.watch.length ? state.watch.map(i => FUNDS[i].code).slice(0, 3).join(', ') + (state.watch.length > 3 ? ' +' + (state.watch.length - 3) : '') : t('pf.watchFNone'), '', 'data-gofunds="watch"')}
      ${mrow('clock', t('ac2.autosave'), t('ac2.autosaveSub'), '', 'data-as-list')}
      ${mrow('target', t('pf.budget'), t('pf.budgetSub'), `<span class="mval num">฿ ${nf(BUDGET, 0)}</span>`, `data-todo="${esc(t('pf.todoBudget'))}"`)}</div>

    <div class="mgroup"><h3>${t('pf.gSettings')}</h3>
      ${line('moon', t('pf.themeTitle'), seg('data-theme-set', [['auto', t('pf.theme.auto')], ['light', t('pf.theme.light')], ['dark', t('pf.theme.dark')]], th, t('pf.themeTitle')))}
      ${line('chat', t('pf.lang'), seg('data-lang', [['th', 'ไทย', ' lang="th"'], ['en', 'EN', ' lang="en"']], LANG, 'ภาษา Language'))}
      ${line('bell', t('pf.notify'), `<button type="button" class="switch" role="switch" aria-checked="${!!prefs.notify}" data-pref="notify" aria-label="${t('pf.notify')}"><i></i></button>`)}
      ${typeof ageBtns === 'function' ? `<div class="mrow static"><span class="mic">${IC.person}</span><span class="mtx"><b>${t('ux.ageTitle')}</b><small>${t('ux.ageSub')}</small></span></div>${ageBtns()}` : ''}</div>

    <div class="mgroup"><h3>${t('ac2.gDocs')}</h3>
      ${ACCT_DOCS.map(([k, f]) => mrow('note', t('ac2.doc.' + k), t('ac2.docSub.' + k), typeof EXT_SVG === 'string' ? `<span class="mval">${EXT_SVG}</span>` : '', `data-acdoc="${f}"`)).join('')}
      ${mrow('audit', t('pf.aiLog'), t('pf.aiLogSub', {n:auditRead().rows.length}), '', 'data-pfgo="ailog"')}
      <details class="acsrc"><summary class="mrow"><span class="mic">${IC.info}</span><span class="mtx"><b>${t('ac2.src')}</b><small>${t('ac2.srcSub')}</small></span>${CHEV}</summary>${typeof dataSourceHTML === 'function' ? dataSourceHTML() : ''}</details></div>

    <div class="mgroup"><h3>${t('pf.gHelp')}</h3>
      ${mrow('chat', t('pf.askAi'), t('pf.askAiSub'), '', 'data-askai')}
      ${mrow('quiz', t('pf.howTo'), t('pf.howToSub'), '', 'data-tour')}
      ${mrow('person', t('pf.ic'), t('pf.icSub'), typeof EXT_SVG === 'string' ? `<span class="mval">${EXT_SVG}</span>` : '', `data-icweb aria-label="${esc(t('pf.icAria'))}"`)}
      ${mrow('info', t('pf.about'), '', '', 'data-about')}
      <div class="about-box" id="aboutbox" hidden><p>${t('pf.aboutText')}</p></div></div>

    <div class="mgroup acdanger">${mrow('reset', t('pf.reset'), t('ac2.resetSub'), '', 'data-reset')}</div>
    <p class="disclaimer" style="padding:0;margin:14px 0 0">${t('pf.privacy')}</p></div>`;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const d = e.target.closest ? e.target.closest('[data-acdoc]') : null;
    if (d && /^[a-z]+\.md$/.test(d.dataset.acdoc)) window.open(DOC_URL + d.dataset.acdoc, '_blank', 'noopener');
  });
}
