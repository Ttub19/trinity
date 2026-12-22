/* ================= portfolio, transactions, follow, compare, share, quiz, journal, open account =================
   Everything here is a simulation kept in this browser (localStorage). No money or order leaves the device. */
const LS = {
  get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const PORT_KEYS = ['trinity.port.v1', 'trinity.watchs.v1', 'trinity.quiz.v1', 'trinity.journal.v1', 'trinity.recent.v1', 'trinity.path.v1'];
const BACK_SVG = '<svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GOLD_G = 15.244;          // grams in 1 baht-weight of 96.5% gold bar
const DEMO_MIN = 100;           // demo minimum for funds and gold when the source gives none
/* 1-year lows are populated dynamically in local SETSMART mode only (null in public demo mock mode) */

/* ---------- state ---------- */
function port(){
  if (!state.port){
    const p = LS.get('trinity.port.v1', null);
    state.port = p && p.stocks ? p : {stocks:{}, funds:{}, gold:{w:0, cost:0}};
  }
  return state.port;
}
const savePort = () => LS.set('trinity.port.v1', state.port);
state.watchS = LS.get('trinity.watchs.v1', []).filter(id => IPOS[id]);
function toggleWatchS(id){
  const i = state.watchS.indexOf(id);
  if (i < 0) state.watchS.push(id); else state.watchS.splice(i, 1);
  LS.set('trinity.watchs.v1', state.watchS);
  toast(t(i < 0 ? 'pt.watchOn' : 'pt.watchOff', {tk:IPOS[id].ticker}));
}
const quizPassed = () => LS.get('trinity.quiz.v1', false) === true;
function journal(){ if (!state.journal) state.journal = LS.get('trinity.journal.v1', []); return state.journal; }
const saveJournal = () => LS.set('trinity.journal.v1', state.journal);
const buyCount = () => walletState().tx.filter(t => t.k === 'out').length;
const openUnlocked = () => buyCount() >= 3 && quizPassed();
/* ---------- home: beginner path (quiz -> 3 mock buys -> real account) and recently opened cards ---------- */
const recentIds = () => (LS.get('trinity.recent.v1', []) || []).filter(id => IPOS[id]).slice(0, 3);
function noteRecent(id){ if (!IPOS[id]) return; const r = recentIds().filter(x => x !== id); r.unshift(id); LS.set('trinity.recent.v1', r.slice(0, 3)); }
function pathCardHTML(){
  if (LS.get('trinity.path.v1', '') === 'done') return '';
  const q = quizPassed(), n = Math.min(3, buyCount()), ok = q && n >= 3;
  const steps = [[t('path.quiz'), q ? t('path.passed') : t('path.quizSub'), q], [t('path.buy'), t('path.buyN', {n}), n >= 3], [t('path.open'), ok ? t('path.unlocked') : t('path.locked'), false]];
  const cur = !q ? 0 : n < 3 ? 1 : 2, done = steps.filter(s => s[2]).length;
  const cta = cur === 0 ? '<button class="btn" type="button" data-goquiz>' + t('path.ctaQuiz') + '</button>'
    : cur === 1 ? '<button class="btn" type="button" data-jump="stocklist">' + t('path.ctaPick') + '</button>'
    : '<button class="btn" type="button" data-goopen data-pathdone>' + t('path.ctaOpen') + '</button>';
  return `<section class="pathcard" aria-labelledby="path-h">
    <div class="path-top"><h2 id="path-h">${t('path.title')}</h2><span class="num">${done} / 3</span><button type="button" class="path-x" data-pathhide aria-label="${t('path.hide')}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
    <ol class="path-steps">${steps.map(([lbl, s, d], i) => `<li class="${d ? 'ps-ok' : i === cur ? 'ps-cur' : ''}"${i === cur ? ' aria-current="step"' : ''}><i aria-hidden="true">${d ? '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3l2.3 2.3L9.5 3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i + 1}</i><b>${lbl}</b><span>${s}</span></li>`).join('')}</ol>
    ${cta}</section>`;
}
function recentHTML(){
  const r = recentIds(); if (!r.length) return '';
  return `<section class="recent" aria-labelledby="recent-h"><h2 id="recent-h">${t('home.recent')}</h2><div class="recent-row">${r.map(id => { const s = IPOS[id], q = LIVE.th[s.ticker] || {}; return `<button type="button" data-open="${id}"><b>${s.ticker}</b><span>${esc(s.brand.split(' · ')[0])}</span>${q.l ? `<em class="num">${nf(q.l)} <small class="${q.p < 0 ? 'dn' : q.p > 0 ? 'up' : ''}">${q.p > 0 ? '+' : ''}${nf(q.p)}%</small></em>` : ''}</button>`; }).join('')}</div></section>`;
}
const pxOf = id => (LIVE.th[IPOS[id].ticker] || {}).l || IPOS[id].simPrice;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

/* one place that moves money and units: wallet out, holding in, history row, optional reason */
/* unit word by type (old saved rows keep their own unitLabel for other types) */
const unitOf = (kind, unitLabel) => kind === 'stock' ? t('pt.unitShare') : kind === 'gold' ? t('pt.unitGold') : kind === 'fund' ? t('fn.unit') : (unitLabel || '');
function recordBuy({t:kind, id, name, q, amt, cost, why, unitLabel}){
  const w = walletState(), p = port(), d = todayISO();
  /* funds: units at the latest real NAV (js/43-fundnav.js); without a NAV the buy keeps only the amount */
  const fn = kind === 'fund' && typeof fundNav === 'function' ? fundNav(id) : null;
  if (fn) q = fundUnits(amt, fn.nav);
  w.bal = Math.round((w.bal - amt) * 100) / 100;
  w.tx.unshift({d, k:'out', a:amt, t:kind, id, q, ...(q > 0 ? {px:fn ? fn.nav : Math.round(amt / q * 1e4) / 1e4} : {}), ...(fn ? {navDate:fn.date} : {}), m:t('pt.txBuy', {kind:t('pt.k.' + (kind === 'stock' || kind === 'fund' ? kind : 'gold')), name, qty:q ? ' ' + q + ' ' + unitOf(kind, unitLabel) : ''})});
  w.tx = w.tx.slice(0, 80); saveWallet();
  if (kind === 'stock'){ const h = p.stocks[id] || {q:0, cost:0}; h.q += q; h.cost += amt; p.stocks[id] = h; }
  if (kind === 'fund'){ const h = p.funds[id] || {amt:0}; h.amt += amt; if (fn && q > 0){ h.u = Math.round(((h.u || 0) + q) * 1e4) / 1e4; h.ua = (h.ua || 0) + amt; } p.funds[id] = h; }
  if (kind === 'gold'){ p.gold.w += q; p.gold.cost += amt; }
  savePort();
  if (why && why.trim()){ journal().unshift({d, t:kind, id, name, q, unitLabel, amt, why:why.trim().slice(0, 200), ans:null}); saveJournal(); }
}
/* money free to spend: the balance less what waiting buy orders have set aside (js/44-orders.js) */
const freeBal = () => Math.round((walletState().bal - (typeof ordHeldCash === 'function' ? ordHeldCash() : 0)) * 100) / 100;
function balanceOK(amt){ return freeBal() >= amt; }
function shortMsg(amt){ return t('pt.short', {n:nf(amt - freeBal())}); }

/* ---------- shared bits ---------- */
function pageTop(title, chip){ return `<div class="topbar"><button class="back" type="button" data-goback aria-label="${t('pt.back')}">${BACK_SVG}</button><b class="pftitle">${title}</b>${chip ? `<span class="chip sim">${chip}</span>` : '<span></span>'}</div>`; }
function goBack(){ const b = state.back; navBack(b ? {...b, back:null} : {screen:'home'}); }
const WHY_OPTS = {stock:['s1', 's2', 's3', 's4'], fund:['f1', 'f2', 's4'], gold:['g1', 'f2', 'g3']};
const whyBox = (subject, kind = 'stock') => `<div class="card whybox"><label for="why"><b>${t('pt.whyTitle', {s:esc(subject), s2:esc(String(subject).trim())})}</b></label>
  <p class="small muted" style="margin:2px 0 8px">${t('pt.whyNote')}</p>
  <div class="quick whyq">${WHY_OPTS[kind].map(k => t('pt.why.' + k)).map(x => `<button type="button" data-why="${esc(x)}">${x}</button>`).join('')}</div>
  <textarea id="why" rows="2" maxlength="200" placeholder="${t('pt.whyPh')}"></textarea></div>`;
function bindWhy(app){ app.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { const el = document.getElementById('why'); el.value = b.dataset.why; el.focus(); })); }
const emptyCard = (title, body, btn, attr) => `<div class="card bempty"><img src="${OWL}" alt="" width="56" height="56"><b>${title}</b><p>${body}</p>${btn ? `<button class="btn" type="button" ${attr}>${btn}</button>` : ''}</div>`;

/* ---------- portfolio: overview + one page per type ---------- */
const PT = ['all', 'cash', 'stock', 'fund', 'gold'];
const ptName = k => t('pt.tab.' + k);
function portTotals(){
  const p = port(), g = LIVE.gold;
  const st = Object.entries(p.stocks).reduce((a, [id, h]) => ({v:a.v + h.q * pxOf(id), c:a.c + h.cost, n:a.n + 1}), {v:0, c:0, n:0});
  const fv = (id, h) => typeof fundValue === 'function' ? fundValue(h, (fundNav(id) || {}).nav) : h.amt;
  const fd = Object.entries(p.funds).reduce((a, [id, h]) => ({v:a.v + fv(id, h), c:a.c + h.amt, n:a.n + 1}), {v:0, c:0, n:0});
  const gd = {v:p.gold.w * g.barBuy, c:p.gold.cost, n:p.gold.w > 0 ? 1 : 0};
  return {st, fd, gd, inv:st.v + fd.v + gd.v, cash:walletState().bal};
}
const plHTML = (v, c) => { const d = v - c, pc = c ? d / c * 100 : 0; const k = d > 0.004 ? 'up' : d < -0.004 ? 'down' : 'flat'; return `<span class="chg ${k}">${TRI[k]}<span class="num">${d >= 0 ? '+' : '−'}${nf(Math.abs(d))} (${nf(Math.abs(pc))}%)</span></span>`; };
const txIcon = x => x.k === 'in' ? '+' : x.k === 'wd' ? '↑' : ({stock:1, fund:1, gold:1}[x.t] ? t('pt.ic.' + x.t) : '−');
function txRowHTML(x){
  const open = x.t === 'stock' && IPOS[x.id] ? `data-open="${x.id}"` : x.t === 'fund' && FUNDS[x.id] ? `data-fund="${x.id}"` : '';
  return `<${open ? 'button type="button"' : 'div'} class="srow txrow ${open ? '' : 'static'}" ${open}><span class="txi ${x.k === 'in' ? 'in' : 'out'}" aria-hidden="true">${txIcon(x)}</span><span class="sr-id"><b>${esc(x.m)}</b><span class="sub"><em>${fmtD(x.d)} · ${t(x.k === 'in' ? 'pt.moneyIn' : 'pt.moneyOut')}</em></span></span><span class="sr-px"><b class="num ${x.k === 'in' ? 'up' : ''}">${x.k === 'in' ? '+' : '−'}${nf(x.a)}</b> <small>THB</small></span></${open ? 'button' : 'div'}>`;
}
const ACT_IC = {
  topup:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 4v14M4 11h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  stock:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3.5 16l5-5.5 3.5 3 6.5-7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fund:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 9.5L11 4l7 5.5M6 10v6.5M9.3 10v6.5M12.7 10v6.5M16 10v6.5M3.5 18.5h15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gold:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 16h7l-1.5-5h-4zM12 16h7l-1.5-5h-4zM7.5 10h7L13 5H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  tx:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M5 7h12l-3-3M17 15H5l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const EYE_IC = on => on
  ? '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 3l14 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
  : '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="10" r="2.6" fill="currentColor"/></svg>';
/* Assets: the overview leads with what you hold; each type tab is a sortable table. Numbers come from 36-assets.js */
function portScreen(){
  const pt = state.pt || 'all', hid = asHidden(), sortBy = state.asSort === 'pl' ? 'pl' : 'value';
  const eye = `<button type="button" class="aseye" data-ashide aria-pressed="${hid}" aria-label="${t(hid ? 'asp.eyeShow' : 'asp.eyeHide')}">${EYE_IC(hid)}</button>`;
  /* the page's colour block holds the title and the tabs (css/vivid.css) */
  const head = `<div class="pgband pg-assets">` + (state.back ? pageTop(t('pt.myAssets'), t('pt.sim')) : `<div class="ashead"><h1>${t('pt.myAssets')}</h1>${eye}<span class="chip sim">${t('pt.simMoney')}</span></div>`);
  const chips = `<div class="aschips" role="tablist" aria-label="${t('pt.assetTypes')}">${PT.map(k => `<button role="tab" type="button" class="k-${k}" data-pt="${k}" aria-selected="${pt === k}">${pt !== 'all' && k === 'all' ? '← ' : ''}${ptName(k)}</button>`).join('')}</div></div>`;
  const all = asHoldings(), sortBtn = `<button type="button" class="aspill" data-assort>${t(sortBy === 'pl' ? 'asp.sortP' : 'asp.sortV')} ⇅</button>`;
  const note = `<p class="disclaimer" style="padding:0 20px">${typeof isMockData === 'function' && !isMockData() ? t(state.mdata && state.mdata.mode === 'real' ? 'pt.allNoteReal' : 'pt.allNoteLive', {d:LIVE.asof, g:typeof goldNote === 'function' ? goldNote() : ''}) : t('pt.allNoteMock')} ${t('pt.allNoteFund')}</p>`;
  if (pt === 'all'){
    const T = asTotals(all);
    return head + chips + asSumHTML('all', all, T) + asNextHTML()
      + `<div class="ash2 row2"><h2>${t('asp.hold')}</h2>${sortBtn}</div>
      <div class="aslist">${asSort(all, sortBy).map(r => asRowHTML(r, T, 'all')).join('')}</div>
      <div class="astools" role="group" aria-label="${t('asp.tools')}">
        <button type="button" data-gotx>${t('asp.tool.tx')}</button><button type="button" data-as-list>${t('asp.tool.as')}</button>
        <button type="button" data-tm>${t('asp.tool.tm')}</button><button type="button" data-goalloc>${t('asp.tool.al')}</button>
        <button type="button" data-gojournal>${t('asp.tool.j')}</button></div>` + note;
  }
  const rows = all.filter(r => r.k === pt), T = asTotals(rows);
  if (pt === 'cash'){
    const w = walletState();
    return head + chips + asSumHTML('cash', rows, T)
      + `<div class="bbtns" style="margin:0 16px"><button class="btn" type="button" data-pf-topup>${t('pt.topupSim')}</button><button class="ghostbtn" type="button" data-gotx>${t('pt.allTx')}</button></div>
      <div class="ash2 row2"><h2>${t('pt.cashRecent')}</h2></div>
      <div class="slist">${w.tx.slice(0, 8).map(txRowHTML).join('')}</div>
      <p class="disclaimer" style="padding:0 20px">${t('pt.cashNote')}</p>`;
  }
  const goA = {stock:'data-goto="home"', fund:'data-goto="funds"', gold:'data-buygold'}[pt];
  if (!rows.length) return head + chips + emptyCard(t('pt.no' + pt[0].toUpperCase() + pt.slice(1)), t('asp.empty.' + pt), t('asp.invest'), goA);
  const more = rows.length < 3 ? `<div class="asmore"><span>${t('asp.more.' + pt, {n:Math.max(0, Object.keys(IPOS).length - rows.length)})}</span><button type="button" class="btn" ${goA}>${t('asp.more.' + pt + 'Btn')}</button></div>` : '';
  const src = pt === 'stock' ? `${typeof srcLine === 'function' ? srcLine() : t('pt.simPrice')} · ${t('pt.costFee')}` : pt === 'fund' ? t('pt.fundNote') : `${t('pt.goldSpread', {n:nf(LIVE.gold.barSell - LIVE.gold.barBuy, 0)})} ${t('pt.goldSrc', {no:LIVE.gold.no, t:LIVE.gold.t})}`;
  return head + chips + asSumHTML(pt, rows, T)
    + `<div class="ash2 row2"><span class="muted small">${t('asp.n', {n:rows.length})} · ${t('asp.cols')}</span>${sortBtn}</div>
    <div class="aslist">${asSort(rows, sortBy).map(r => asRowHTML(r, T, 'tab')).join('')}</div>${more}
    <p class="disclaimer" style="padding:0 20px">${src}</p>`;
}
/* ---------- transactions ---------- */
const TXF = ['all', 'buy', 'in', 'wd'];
function txScreen(){
  const w = walletState(), f = state.txf || 'all';
  const rows = w.tx.filter(x => f === 'all' || (f === 'buy' ? x.k === 'out' : f === 'wd' ? x.k === 'wd' : x.k === 'in'));
  let last = '', html = '';
  rows.forEach((x, i) => {
    if (x.d !== last){ html += `${i ? '</div>' : ''}<h3 class="txday">${fmtD(x.d)}</h3><div class="slist">`; last = x.d; }
    const open = x.t === 'stock' && IPOS[x.id] ? `data-open="${x.id}"` : x.t === 'fund' && FUNDS[x.id] ? `data-fund="${x.id}"` : '';
    html += `<${open ? 'button type="button"' : 'div'} class="srow txrow ${open ? '' : 'static'}" ${open}><span class="txi ${x.k === 'in' ? 'in' : 'out'}" aria-hidden="true">${txIcon(x)}</span><span class="sr-id"><b>${esc(x.m)}</b><span class="sub"><em>${t(x.k === 'in' ? 'pt.moneyIn' : 'pt.moneyOut')}</em></span></span><span class="sr-px"><b class="num ${x.k === 'in' ? 'up' : ''}">${x.k === 'in' ? '+' : '−'}${nf(x.a)}</b> <small>THB</small></span></${open ? 'button' : 'div'}>`;
  });
  if (rows.length) html += '</div>';
  const inSum = w.tx.filter(x => x.k === 'in').reduce((s, x) => s + x.a, 0), outSum = w.tx.filter(x => x.k === 'out' || x.k === 'wd').reduce((s, x) => s + x.a, 0);
  return pageTop(t('pt.txTitle'), t('pt.sim')) + `
    <div class="txsum"><div><span>${t('pt.moneyIn')}</span><b class="num up">+${nf(inSum)}</b></div><div><span>${t('pt.moneyOut')}</span><b class="num">${outSum ? '−' : ''}${nf(outSum)}</b></div><div><span>${t('pt.left')}</span><b class="num">${nf(w.bal)}</b></div></div>
    <div class="cats" role="group" aria-label="${t('pt.txFilter')}">${TXF.map(k => `<button type="button" data-txf="${k}" aria-pressed="${f === k}">${t('pt.txf.' + k)}</button>`).join('')}</div>
    ${rows.length ? html : emptyCard(t('pt.noTx'), t(f === 'buy' ? 'pt.noTxBuy' : 'pt.noTxCat'))}
    <p class="disclaimer">${t('pt.txNote')}</p>`;
}

/* ---------- fund buy ---------- */
function fundBuyScreen(f){
  /* judges: suggest 500-1,000 baht by default; quick picks never go under the fund's own minimum */
  const st = fundStatus(f), closed = st && st.s !== 'open', min = f.min || DEMO_MIN, amt = state.famt ?? Math.max(min, 1000);
  const picks = [500, 1000, 2000].filter(x => x >= min), quick = picks.length ? picks : [min];
  if (state.fdone) return pageTop(t('pt.act.fund'), t('pt.sim')) + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>${t('pt.fDone')}</h3><p class="num">${f.code} ${nf(state.fdone)} ${t('pt.baht')}</p><p class="small muted">${t('pt.fDoneSub')}</p><button class="btn" type="button" data-goport="fund">${t('pt.fSeePort')}</button><button class="textbtn" type="button" data-goback>${t('pt.fBack')}</button></div></div>`;
  return pageTop(t('pt.act.fund'), t('pt.sim')) + `
    <div class="buyhead"><div class="m">${esc(f.amc)} · ${esc(dl(f.kind))}</div><h2>${t('pt.buyX', {x:f.code})}</h2><div class="price"><span>${esc(f.name)}</span></div></div>
    <div class="buywrap">
      ${closed ? `<div class="card"><b>${st.label}</b><p class="small" style="margin:4px 0 0">${t('pt.fClosed', {p:fmtP(f)})}</p></div>` : ''}
      <div class="card riskline"><b>${t('pt.fRisk', {n:f.risk || '–'})}</b><span>${esc(RISK_TXT[f.risk] || t('pt.fRiskSee'))}</span></div>
      ${typeof taxNoteHTML === 'function' ? taxNoteHTML(f) : ''}
      <div class="card"><label for="famt"><b>${t('pt.amtBaht')}</b></label>
        <div class="amtinput"><span>฿</span><input id="famt" type="number" inputmode="numeric" min="${min}" step="1" value="${amt}" ${closed ? 'disabled' : ''}></div>
        <div class="quick">${quick.map(x => `<button type="button" data-famt="${x}" ${closed ? 'disabled' : ''}>${x.toLocaleString('en-US')}</button>`).join('')}</div>
        ${typeof fundNavLine === 'function' ? `<p class="hintline" id="fnavline">${fundNavLine(f.id, amt)}</p>` : ''}
        <p class="hintline" id="famthint">${f.min ? t('pt.fMin', {n:f.min.toLocaleString('en-US')}) : t('pt.fMinDemo', {n:DEMO_MIN})} · ${t('pt.haveSim', {n:nf(walletState().bal)})}</p></div>
      ${closed ? '' : whyBox(' ' + f.code, 'fund')}
      <label class="ack"><input type="checkbox" id="fack" ${closed ? 'disabled' : ''}><span>${t('pt.fAck')}</span></label>
      <button class="btn confirm" type="button" id="fgo" disabled>${t('pt.fGo')}</button>
      <p class="disclaimer" style="padding:0;margin:0">${t('pt.fNote')}</p>
    </div>`;
}
function bindFundBuy(app){
  const f = FUNDS[state.fund], inp = document.getElementById('famt'); if (!inp) return;
  const min = f.min || DEMO_MIN, ack = document.getElementById('fack'), btn = document.getElementById('fgo'), hint = document.getElementById('famthint');
  const paint = () => { const v = Math.round(+inp.value || 0); state.famt = v; const ok = v >= min && balanceOK(v);
    hint.textContent = v < min ? t('pt.minN', {n:min.toLocaleString('en-US')}) : !balanceOK(v) ? shortMsg(v) : t('pt.afterBuy', {n:nf(walletState().bal - v)});
    hint.classList.toggle('bad', !ok); btn.disabled = !(ok && ack.checked);
    const nl = document.getElementById('fnavline'); if (nl && typeof fundNavLine === 'function') nl.textContent = fundNavLine(f.id, v); };
  inp.addEventListener('input', paint); ack.addEventListener('change', paint);
  app.querySelectorAll('[data-famt]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.famt; paint(); }));
  btn.addEventListener('click', () => { const v = Math.round(+inp.value); recordBuy({t:'fund', id:f.id, name:f.code, amt:v, why:document.getElementById('why').value}); state.fdone = v; rerender(); });
  bindWhy(app); paint();
}

/* ---------- gold buy ---------- */
function goldBuyScreen(){
  const g = LIVE.gold, amt = state.gamt ?? 1000;
  if (state.gdone) return pageTop(t('pt.gTitle'), t('pt.sim')) + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>${t('pt.gDone')}</h3><p class="num">${nf(state.gdone.q, 4)} ${t('pt.unitGold')} · ${nf(state.gdone.a)} ${t('pt.baht')}</p><button class="btn" type="button" data-goport="gold">${t('pt.gSeePort')}</button><button class="textbtn" type="button" data-goback>${t('pt.gBack')}</button></div></div>`;
  return pageTop(t('pt.gTitle'), t('pt.sim')) + `
    <div class="buyhead"><div class="m">${t('pt.goldBar')} · ${g.sim ? t('pt.simData') : t('pt.gta', {t:g.t})}</div><h2>${t('pt.act.gold')}</h2><div class="price"><b class="num">${nf(g.barSell, 0)}</b><span>${t('pt.gPer')}</span></div></div>
    <div class="buywrap">
      <div class="card"><label for="gamt"><b>${t('pt.gAmt')}</b></label>
        <div class="amtinput"><span>฿</span><input id="gamt" type="number" inputmode="numeric" min="${DEMO_MIN}" step="1" value="${amt}"></div>
        <div class="quick">${[500, 1000, 2000].map(x => `<button type="button" data-gamt="${x}">${x.toLocaleString('en-US')}</button>`).join('')}</div>
        <p class="hintline" id="gamthint"></p></div>
      <div class="card"><div class="metric"><span>${t('pt.gGet')}</span><b class="num" id="gw"></b></div><div class="metric"><span>${t('pt.gSellNow', {n:nf(g.barBuy, 0)})}</span><b class="num" id="gback"></b></div>
        <p class="small muted" style="margin:8px 0 0">${t('pt.gSpread', {n:nf(g.barSell - g.barBuy, 0)})}</p></div>
      ${whyBox(t('pt.k.gold'), 'gold')}
      <label class="ack"><input type="checkbox" id="gack"><span>${t('pt.gAck')}</span></label>
      <button class="btn confirm" type="button" id="ggo" disabled>${t('pt.gGo')}</button>
      <p class="disclaimer" style="padding:0;margin:0">${t('pt.gNote', {n:DEMO_MIN})}</p>
    </div>`;
}
function bindGoldBuy(app){
  const inp = document.getElementById('gamt'); if (!inp) return;
  const g = LIVE.gold, ack = document.getElementById('gack'), btn = document.getElementById('ggo'), hint = document.getElementById('gamthint');
  const paint = () => { const v = Math.round(+inp.value || 0); state.gamt = v; const w = v / g.barSell, ok = v >= DEMO_MIN && balanceOK(v);
    document.getElementById('gw').textContent = t('pt.gW', {w:nf(w, 4), g:nf(w * GOLD_G)});
    document.getElementById('gback').textContent = `${nf(w * g.barBuy)} ${t('pt.baht')}`;
    hint.textContent = v < DEMO_MIN ? t('pt.minN', {n:DEMO_MIN}) : !balanceOK(v) ? shortMsg(v) : t('pt.haveSim', {n:nf(walletState().bal)});
    hint.classList.toggle('bad', !ok); btn.disabled = !(ok && ack.checked); };
  inp.addEventListener('input', paint); ack.addEventListener('change', paint);
  app.querySelectorAll('[data-gamt]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.gamt; paint(); }));
  btn.addEventListener('click', () => { const v = Math.round(+inp.value), w = Math.round(v / g.barSell * 1e4) / 1e4; recordBuy({t:'gold', id:'gold', name:t('pt.goldName'), q:w, unitLabel:t('pt.unitGold'), amt:v, why:document.getElementById('why').value}); state.gdone = {q:w, a:v}; rerender(); });
  bindWhy(app); paint();
}
const DONE_SVG = '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--good-soft)"/><path d="M17 29l7.5 7.5L39 21" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------- quiz before the first simulated buy ---------- */
/* text comes from t() through getters, so it follows the current language on every render */
/* Beginner quiz: 3 choices per question, in a new random order each time the quiz starts.
   One wrong answer shows the right one with the reason, then sends the user back to question 1,
   so tapping at random passes only 1 time in 27 instead of always. */
const QUIZ_CHOICES = 3;
const QUIZ = [0, 0, 1].map((ok, i) => ({ok, get q(){ return t(`pt.q${i}`); }, get a(){ return Array.from({length:QUIZ_CHOICES}, (_, k) => t(`pt.q${i}a${k}`)); }, get ex(){ return t(`pt.q${i}ex`); }}));
/* one shuffled list of choice numbers per question (Fisher-Yates) */
function quizOrder(rand = Math.random){
  return QUIZ.map(() => {
    const o = Array.from({length:QUIZ_CHOICES}, (_, k) => k);
    for (let k = o.length - 1; k > 0; k--){ const j = Math.floor(rand() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
    return o;
  });
}
function quizScreen(){
  const i = state.qi || 0, done = i >= QUIZ.length;
  const bar = `<div class="qbar" aria-hidden="true">${QUIZ.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
  if (done) return pageTop(t('pt.quiz')) + `<div class="quiz qdone"><img src="${OWL}" alt="" width="96" height="96"><span class="chip c-good">${t('pt.qBadge')}</span><h2>${t('pt.qAll')}</h2><p>${t('pt.qAllSub')}</p><button class="btn" type="button" data-quizgo>${t(state.quizNext ? 'pt.qGoBuy' : 'pt.back')}</button></div>`;
  if (!Array.isArray(state.qord) || state.qord.length !== QUIZ.length) state.qord = quizOrder();
  const Q = QUIZ[i], ans = state.qa, answered = ans != null, right = ans === Q.ok, a = Q.a;
  /* after any answer: lock the choices and mark the right one, and the wrong pick if there was one */
  const cls = k => !answered ? '' : k === Q.ok ? 'right' : k === ans ? 'wrong' : '';
  return pageTop(t('pt.quiz3')) + `<div class="quiz">
    <p class="small muted" style="margin:0 0 10px">${t('pt.qIntro')}</p>${bar}
    <small class="muted">${t('pt.qN', {i:i + 1, n:QUIZ.length})}</small><h2>${Q.q}</h2>
    <div class="qopts" role="group" aria-label="${t('pt.qOpts')}">${state.qord[i].map(k => `<button type="button" data-qa="${k}" class="${cls(k)}" ${answered ? 'disabled' : ''}>${a[k]}</button>`).join('')}</div>
    ${answered ? `<p class="qex ${right ? 'ok' : 'no'}" role="status">${right ? t('pt.qRight') : t('pt.qWrong', {a:a[Q.ok]})} ${Q.ex}</p>` : ''}
    ${right ? `<button class="btn" type="button" data-qnext>${t(i < QUIZ.length - 1 ? 'pt.qNext' : 'pt.qResult')}</button>` : ''}
    ${answered && !right ? `<button class="btn" type="button" data-qrestart>${t('pt.qRestart')}</button>` : ''}</div>`;
}

/* ---------- journal ---------- */
/* answers are saved as codes; older saves kept the Thai label, so map those back */
const JANS = ['yes', 'changed', 'unsure'], JANS_OLD = {'ยังจริงอยู่':'yes', 'เปลี่ยนไปแล้ว':'changed', 'ไม่แน่ใจ':'unsure'};
const jansText = v => { const c = JANS_OLD[v] || v; return JANS.includes(c) ? t('pt.jans.' + c) : esc(v); };
function journalScreen(){
  const j = journal(), today = todayISO();
  const card = (e, i) => { const due = addDays(e.d, 30), ready = due <= today || state.jdemo;
    return `<div class="card jcard ${ready && !e.ans ? 'due' : ''}"><div class="jtop"><b>${e.t === 'gold' ? t('pt.goldName') : esc(e.name)}${e.q ? ' · ' + (e.t === 'gold' ? nf(e.q, 4) : fmt(e.q)) + ' ' + esc(unitOf(e.t, e.unitLabel)) : ''}</b><span class="chip ${e.ans ? 'c-good' : ready ? 'c-warn' : 'c-info'}">${e.ans ? t('pt.jDone') : ready ? t('pt.jDue') : t('pt.jOn', {d:fmtD(due)})}</span></div>
      <small class="muted">${t('pt.jBought', {d:fmtD(e.d), n:nf(e.amt)})}</small><p class="jwhy">"${esc(e.why)}"</p>
      ${e.ans ? `<p class="small" style="margin:0">${t('pt.jYour')} <b>${jansText(e.ans)}</b></p>` : ready ? `<b class="small">${t('pt.jAsk')}</b><div class="quick">${JANS.map(c => `<button type="button" data-jans="${i}" data-v="${c}">${t('pt.jans.' + c)}</button>`).join('')}</div>` : ''}
      ${e.t === 'stock' && IPOS[e.id] ? `<button class="textbtn" type="button" data-open="${e.id}">${t('pt.jOpen', {tk:IPOS[e.id].ticker})}</button>` : ''}</div>`; };
  const pending = j.filter(e => !e.ans && addDays(e.d, 30) > today).length;
  return pageTop(t('pt.journal')) + `<p class="ftintro">${t('pt.jIntro')}</p>
    ${j.length ? `<div class="jlist">${j.map(card).join('')}</div>${pending && !state.jdemo ? `<button class="ghostbtn" type="button" data-jdemo style="margin:12px 16px 0">${t('pt.jDemo')}</button>` : ''}`
      : emptyCard(t('pt.jNone'), t('pt.jNoneSub'))}
    <p class="disclaimer">${t('pt.jNote')}</p>`;
}

/* ---------- open a real account ---------- */
function openScreen(){
  const n = Math.min(3, buyCount()), q = quizPassed(), ok = n >= 3 && q;
  return pageTop(t('pt.openReal')) + `<div class="openw">
    <div class="card openstat ${ok ? 'ok' : ''}"><img src="${OWL}" alt="" width="44" height="44"><div><b>${t(ok ? 'pt.oReady' : 'pt.oNotYet')}</b>
      <ul class="small"><li class="${n >= 3 ? 'y' : ''}">${t('pt.oBuys', {n})}</li><li class="${q ? 'y' : ''}">${t('pt.oQuiz')} ${q ? '✓' : ''}</li></ul></div></div>
    ${typeof parentCard === 'function' ? parentCard() : ''}
    <h3 class="fh">${t('pt.oNeed')}</h3>
    <ol class="steps2"><li><b>${t('pt.oId')}</b><span>${t('pt.oIdSub')}</span></li><li><b>${t('pt.oBank')}</b><span>${t('pt.oBankSub')}</span></li><li><b>${t('pt.oSuit')}</b><span>${t('pt.oSuitSub')}</span></li></ol>
    <p class="small muted" style="margin:0 20px">${t('pt.oRules')}</p>
    <div class="card warnbox"><b>${t('pt.oNoRush')}</b> ${t('pt.oNoRushSub')}</div>
    <button type="button" class="duecard" data-gokyc><b>${t('pt.oTry')}</b><small>${t('pt.oTrySub')}</small></button>
    ${icCard()}
    <div class="openbtns">${ok ? `<a class="btn" href="${IC_URL}" target="_blank" rel="noopener"><span>${t('pt.goWeb')}</span></a>` : `<button class="btn" type="button" disabled>${t('pt.oLocked')}</button>`}<button class="textbtn" type="button" data-goto="home">${t('pt.oKeep')}</button></div></div>`;
}

/* ---------- hand-off to a licensed investment consultant (IC) at Trinity ----------
   The app teaches; personal buy/sell advice must come from a licensed IC. In the demo this only
   opens Trinity's official website in a new tab: no call, no form, nothing sent from the app. */
const IC_URL = 'https://www.trinitythai.com/';
const EXT_SVG = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 3H3v8h8V8.5M8 3h3v3M11 3L6.5 7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* kept small: a short note and one link (the big button below goes to the same website) */
function icCard(){
  return `<div class="iccard"><b>${t('pt.icTitle')}</b>
    <p>${t('pt.icBody')}</p>
    <a class="iclink" href="${IC_URL}" target="_blank" rel="noopener"><span>${t('pt.icLink')}</span>${EXT_SVG}</a></div>`;
}
function icLine(){
  return `<a class="icline" href="${IC_URL}" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="7.5" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 18.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${t('pt.icLine')}</span>${EXT_SVG}</a>`;
}

/* ---------- compare two stocks ---------- */
const ST_TXT = {crit:'crit', warn:'warn', ok:'good', na:'na'};
function cmpCol(s){
  const q = LIVE.th[s.ticker] || {}, f = s.fin, n = f.profit.length, last = f.profit[n - 1], prev = n > 1 ? f.profit[n - 2] : null, g = prev ? (last / prev - 1) * 100 : null;
  const ix = Object.values(INDEXES).filter(x => x.stocks.includes(s.id)).map(x => x.name).join(' · ') || t('pt.cNoIx');
  const noData = `<span class="st st-na">${t('pt.noData')}</span>`;
  const h = HOLDERS[s.id], st = k => { const v = s.checks[k]; return `<span class="st st-${ST_TXT[v]}">${t('pt.st.' + v)}</span>`; };
  return {
    price: q.l ? `${nf(q.l)} <small>${q.p > 0 ? '+' : ''}${nf(q.p)}%</small>` : nf(s.simPrice),
    pe: q.pe ? t('pt.times', {n:nf(q.pe)}) : noData,
    dy: q.dy ? nf(q.dy) + '%' : noData,
    profit: `${f.est && f.est.includes(n - 1) ? '≈' : ''}${t('pt.mBaht', {n:fmt(last)})}<br><small>${f.title || t('pt.netProfit')} ${f.labels[n - 1]}</small>`,
    growth: g === null ? `<span class="st st-na">${t('pt.cNoPrev')}</span>` : `<span class="st st-${g < 0 ? 'crit' : 'good'}">${g > 0 ? '+' : ''}${nf(g, 1)}%</span>`,
    found: (n => n ? t('pt.cFound', {n}) : t('pt.cFoundNone', {k:passCount(s)}))(foundCount(s)),
    swing: st('swing'), debt: st('debt'), oneoff: st('oneoff'), ix,
    holder: h ? `${esc(h.list[0][0])} <small>${nf(h.list[0][1])}%</small>` : noData
  };
}
const CMP_ROWS = ['price', 'pe', 'dy', 'profit', 'growth', 'found', 'swing', 'oneoff', 'debt', 'ix', 'holder'];
function compareScreen(){
  const a = IPOS[state.cmpA] || IPOS.cbg, ids = Object.keys(IPOS).filter(id => id !== a.id), b = IPOS[state.cmpB] && state.cmpB !== a.id ? IPOS[state.cmpB] : IPOS[a.id === 'osp' ? 'cbg' : (a.cat === 'food' ? 'osp' : ids[0])];
  const A = cmpCol(a), B = cmpCol(b);
  return pageTop(t('pt.cTitle')) + `
    <div class="cmphead"><button type="button" class="cmpa" data-open="${a.id}"><b>${a.ticker}</b><small>${esc(a.brand.split(' · ')[0])}</small></button>
      <label class="cmpb"><span class="sr">${t('pt.cPick')}</span><select id="cmpsel">${ids.map(id => `<option value="${id}" ${id === b.id ? 'selected' : ''}>${IPOS[id].ticker} · ${esc(IPOS[id].brand.split(' · ')[0])}</option>`).join('')}</select></label></div>
    <div class="cmptable">${CMP_ROWS.map(k => `<div class="cmprow"><span class="cl">${t('pt.cr.' + k)}</span><span>${A[k]}</span><span>${B[k]}</span></div>`).join('')}</div>
    <div class="card owlnote"><img src="${OWL}" alt="" width="36" height="36"><p>${t('pt.cOwl')}</p></div>
    <p class="disclaimer">${typeof isMockData === "function" && !isMockData() ? t(state.mdata && state.mdata.mode === 'real' ? 'pt.cNoteReal' : 'pt.cNoteLive', {d:LIVE.asof}) : t('pt.cNoteMock')} ${t('pt.cNote')}</p>`;
}

/* ---------- share a card as an image ---------- */
function shareScreen(ipo){
  return pageTop(t('pt.sTitle')) + `<div class="sharew">
    <div class="storyprev sp-img"><img id="storyimg" alt="${t('pt.sAlt', {tk:ipo.ticker})}" width="252" height="448"><span class="sp-load">${t('pt.sLoading')}</span></div>
    <p class="small muted" style="text-align:center;margin:12px 20px 0">${t('pt.sNote')}</p>
    <div class="openbtns"><button class="ghostbtn" type="button" data-savepng>${t('pt.sSave')}</button><button class="btn" type="button" data-sharepng>${t('pt.sShare')}</button></div></div>`;
}
/* show the real PNG as the preview, so what you see is exactly what gets saved */
let STORY_URL = null;
async function showStoryPreview(ipo){
  const blob = await storyPNG(ipo), im = document.getElementById('storyimg'); if (!blob || !im) return;
  if (STORY_URL) URL.revokeObjectURL(STORY_URL); STORY_URL = URL.createObjectURL(blob);
  im.src = STORY_URL; im.closest('.storyprev').classList.add('ready');
}
function wrapLines(ctx, text, maxW){
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('th', {granularity:'word'}).segment(text)].map(s => s.segment) : text.split('');
  const lines = []; let cur = '';
  seg.forEach(w => { if (ctx.measureText(cur + w).width > maxW && cur){ lines.push(cur.trim()); cur = w; } else cur += w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
/* wrap, keep at most n lines, and end with … when text was cut */
function clampLines(ctx, text, maxW, n){
  const ls = wrapLines(ctx, text, maxW); if (ls.length <= n) return ls;
  const out = ls.slice(0, n); let last = out[n - 1];
  while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
  out[n - 1] = last + '…'; return out;
}
async function storyPNG(ipo){
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const font = (w, s, f) => `${w} ${s}px ${f === 'd' ? "'Bai Jamjuree'" : "'IBM Plex Sans Thai'"}, sans-serif`;
  try { await document.fonts.ready; } catch(e){}
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const INK = '#111', MUTE = '#6E6E6A', TRACK = '#F3F3F1', GOOD = '#1A7343', CRIT = '#B3261E', WARN = '#8A5200';
  const L = 120, R = W - 120, CW = R - L;
  const text = (t, px, py, w, s, col, f) => { x.font = font(w, s, f); x.fillStyle = col; x.fillText(t, px, py); };
  const label = (t, py) => text(t, L, py, 600, 30, MUTE);
  x.fillStyle = TRACK; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(60, 90, W - 120, H - 180, 48); x.fill();

  /* header */
  const m = await img(MARK), o = await img(OWL); if (m) x.drawImage(m, L, 150, 60, 60);
  text('Trinity 2.0', L + 76, 194, 700, 40, INK, 'd');
  x.font = font(600, 28); const chip = t('pt.pChip'), cw = x.measureText(chip).width + 44;
  x.fillStyle = TRACK; x.beginPath(); x.roundRect(R - cw, 152, cw, 56, 28); x.fill(); text(chip, R - cw + 22, 190, 600, 28, INK);

  /* who */
  let y = 316; text(ipo.ticker, L, y, 700, 104, INK, 'd');
  y += 60; x.font = font(500, 34); text(clampLines(x, `${ipo.brand.split(' · ')[0]} · ${dl(ipo.sector || ipo.market || '')} · ${dl(ipo.when)}`.replace(/ · ·/g, ' ·'), CW, 1)[0], L, y, 500, 34, MUTE);

  /* what it does */
  y += 76; label(t('pt.pWhat'), y); y += 54; x.font = font(500, 38);
  clampLines(x, ipo.what || ipo.summary, CW, 3).forEach(l => { text(l, L, y, 500, 38, INK); y += 52; });

  /* key numbers 2×2 */
  const q = LIVE.th[ipo.ticker] || {}, f = ipo.fin, n = f.profit.length, last = f.profit[n - 1], prev = n > 1 ? f.profit[n - 2] : null, g = prev ? (last / prev - 1) * 100 : null;
  const mock = typeof isStockMock === 'function' ? isStockMock(ipo.ticker) : !!q.sim;
  const NA = t('pt.noData'), tiles = [
    [mock ? t('pt.pPxMock') : t('pt.pPxAt', {d:LIVE.asof.split(' ').slice(0, 3).join(' ')}), q.l ? `${nf(q.l)} ${t('pt.baht')}` : NA, null],
    [mock ? t('pt.pPeMock') : t('pt.pPe'), q.pe ? t('pt.times', {n:nf(q.pe)}) : NA, null],
    [mock ? t('pt.pDyMock') : t('pt.pDy'), q.dy ? `${nf(q.dy)}%` : NA, null],
    [`${f.title || t('pt.netProfit')} ${f.labels[n - 1]}`, `${f.est && f.est.includes(n - 1) ? '≈' : ''}${t('pt.mBaht', {n:fmt(last)})}`, g === null ? null : [t('pt.pVsPrev', {n:`${g > 0 ? '+' : ''}${nf(g, 1)}`}), g < 0 ? CRIT : GOOD]]
  ];
  y += 14; const tw = (CW - 20) / 2, th = 140;
  tiles.forEach(([k, v, sub], i) => {
    const tx = L + (i % 2) * (tw + 20), ty = y + Math.floor(i / 2) * (th + 20);
    x.fillStyle = TRACK; x.beginPath(); x.roundRect(tx, ty, tw, th, 28); x.fill();
    x.font = font(500, 27); text(clampLines(x, k, tw - 56, 1)[0], tx + 28, ty + 46, 500, 27, MUTE);
    text(v, tx + 28, ty + 96, 700, v === NA ? 36 : 48, v === NA ? MUTE : INK, 'd');
    if (sub) text(sub[0], tx + 28, ty + 126, 600, 26, sub[1]);
  });
  y += th * 2 + 20;

  /* profit by year (only when there is more than one year to compare) */
  if (n > 1){
    y += 60; label(t('pt.pHist', {x:f.title || t('pt.netProfit')}), y); y += 62;
    const bh = 80, max = Math.max(...f.profit.map(v => Math.abs(v))) || 1, bw = Math.min(150, (CW - (n - 1) * 30) / n);
    f.profit.forEach((v, i) => {
      const h = Math.max(8, Math.abs(v) / max * bh), bx = L + i * (bw + 30), est = f.est && f.est.includes(i);
      x.fillStyle = v < 0 ? CRIT : i === n - 1 ? INK : '#C9C9C4'; x.beginPath(); x.roundRect(bx, y + bh - h, bw, h, 12); x.fill();
      x.font = font(600, 26); x.fillStyle = MUTE; x.textAlign = 'center';
      x.fillText(`${est ? '≈' : ''}${f.labels[i]}`, bx + bw / 2, y + bh + 36);
      x.fillStyle = INK; x.fillText(fmt(v), bx + bw / 2, y + bh - h - 12); x.textAlign = 'left';
    });
    y += bh + 40;
  }

  /* what to watch out for, then strengths */
  const nf6 = foundCount(ipo), hd = typeof HOLDERS !== 'undefined' && HOLDERS[ipo.id], BOTTOM = H - 344 - (hd ? 142 : 0);
  y += 62; label(nf6 ? t('pt.pWarnN', {n:nf6}) : t('pt.pWarn0', {w:dl(ipo.when), k:passCount(ipo)}), y); y += 18;
  const risk = ipo.signals.length ? [] : [['!', t('pt.pRisk'), WARN]];
  const items = [...ipo.signals.slice(0, 2).map(s => ['!', s.title, s.level === 'crit' ? CRIT : WARN]), ...risk, ...ipo.strengths.slice(0, 4 - Math.min(2, Math.max(1, ipo.signals.length))).map(z => ['+', z, GOOD])];
  let shownStrong = false;
  for (const [k, line, col] of items){
    x.font = font(500, 34); const ls = clampLines(x, line, CW - 70, 2), need = ls.length * 46 + (k === '+' && !shownStrong ? 62 : 0);
    if (y + need > BOTTOM) continue;
    if (k === '+' && !shownStrong){ y += 62; label(t('pt.pGood'), y - 18); shownStrong = true; }
    y += 46; x.fillStyle = col; x.beginPath(); x.arc(L + 20, y - 12, 20, 0, Math.PI * 2); x.fill();
    text(k, L + 20 - (k === '!' ? 5 : 9), y - 2, 700, 30, '#FFFFFF');
    ls.forEach((l, i) => text(l, L + 64, y + i * 46, 500, 34, '#2B2B28')); y += (ls.length - 1) * 46 + 26;
  }

  /* top shareholder */
  if (hd){
    y += 66; label(t('pt.pHolder', {d:hd.asof}), y); y += 50; x.font = font(600, 34);
    text(clampLines(x, `${hd.list[0][0]} ${nf(hd.list[0][1])}%`, CW, 1)[0], L, y, 600, 34, INK);
  }

  /* footer */
  x.fillStyle = '#EEEEEA'; x.fillRect(L, H - 300, CW, 2);
  if (o) x.drawImage(o, L, H - 270, 96, 96);
  x.font = font(600, 28); clampLines(x, t('pt.pFoot'), CW - 120, 2).forEach((l, i) => text(l, L + 120, H - 234 + i * 38, 600, 28, INK));
  x.font = font(500, 24); clampLines(x, `${mock ? t('pt.pSrcMock') : t(state.mdata && state.mdata.mode === 'real' ? 'pt.pSrcReal' : 'pt.pSrcLive', {d:LIVE.asof})} ${t('pt.pFin', {s:f.src.split(' (')[0]})}`, CW - 120, 2).forEach((l, i) => text(l, L + 120, H - 148 + i * 34, 500, 24, MUTE));
  return new Promise(r => c.toBlob(r, 'image/png'));
}
async function savePNG(ipo, share){
  const blob = await storyPNG(ipo); if (!blob){ toast(t('pt.sFail')); return; }
  const file = new File([blob], `trinity-${ipo.ticker}.png`, {type:'image/png'});
  if (share && navigator.canShare && navigator.canShare({files:[file]})){ try { await navigator.share({files:[file], title:`${ipo.ticker} · Trinity 2.0`}); return; } catch(e){ if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t(share ? 'pt.sNoShare' : 'pt.sSaved'));
}

/* ---------- router hooks ---------- */
/* ---------- one government bond: what it is, what the yield means, how people actually hold one ---------- */
function bondScreen(){
  const row = LIVE.bonds.find(b => b[0] === state.bond) || LIVE.bonds[0], [code, name, ttm, y, bp] = row;
  const bill = /^T-BILL/.test(code), yrs = parseFloat(ttm), per10k = 10000 * y / 100;
  const total = bill ? 10000 * y / 100 * yrs : per10k * yrs;
  const near = LIVE.curve.reduce((a, c) => { const t = c[0].includes('เดือน') ? parseFloat(c[0]) / 12 : parseFloat(c[0]); return Math.abs(t - yrs) < Math.abs(a.t - yrs) ? {t, l:c[0], v:c[1]} : a; }, {t:99});
  return pageTop(code, t(bill ? 'pt.bBill' : 'pt.bGov')) + `
    <div class="pthero"><span>${esc(name)}</span><b class="num">${nf(y)}<small> ${t('pt.pctYr')}</small></b>
      <p class="small muted" style="margin:4px 0 0">${t('pt.bYield', {y:esc(ttm)})} · ${bp ? t(bp < 0 ? 'pt.bDown' : 'pt.bUp', {n:nf(Math.abs(bp))}) : t('pt.bSame')}</p>
      <p class="small muted" style="margin:2px 0 0">${LIVE.bondAsof === "ข้อมูลจำลองสำหรับเดโม" ? t('pt.bMock') : t('pt.bLive', {d:LIVE.bondAsof})}</p></div>
    <div class="card about" style="margin:14px 16px 0"><h3 style="margin:0 0 6px">${t('pt.bMeanT')}</h3>
      <p>${t('pt.bMean1', {n:nf(per10k)})}${yrs >= 1 ? t('pt.bMeanLong', {n:nf(total, 0), y:esc(ttm)}) : t('pt.bMeanShort', {n:nf(total), y:esc(ttm)})} ${t('pt.bMean2')}</p>
      <p>${t('pt.bInverse')}</p>
      ${near.l ? `<p class="small muted" style="margin:0">${t('pt.bCurve', {l:esc(near.l), v:nf(near.v)})}</p>` : ''}</div>
    <div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">${t(bill ? 'pt.bBillWhat' : 'pt.bGovWhat')}</h3>
      <p>${t(bill ? 'pt.bBillBody' : 'pt.bGovBody')}</p></div>
    <div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">${t('pt.bHowT')}</h3>
      <ul class="list"><li>${t('pt.bHow1')}</li><li>${t('pt.bHow2')}</li></ul>
      <p class="small muted" style="margin:8px 0 0">${t('pt.bNoBuy')}</p></div>
    <button class="promo" type="button" data-gofunds="term" style="margin-top:14px"><span class="fundico">${FUND_ICON}</span><span><b>${t('pt.bTerm')}</b><span>${t('pt.bTermSub')}</span></span>${CHEV}</button>
    <p class="disclaimer">${t('pt.learnOnly')}</p>`;
}
/* ---------- quote page for a stock that has no Trinity card yet ---------- */
const SEC_TH = ['BANK', 'COMM', 'ENERG', 'ICT', 'HELTH', 'FOOD', 'TOURISM', 'MEDIA', 'TRANS'];
function quoteScreen(){
  const sym = state.quote, us = state.qm === 'US', q = us ? LIVE.us[sym] : thQuote(sym);
  if (!q) return pageTop(t('pt.qNotFound')) + emptyCard(t('pt.qNoData'), t('pt.qNoDataSub'));
  const own = !us && Object.values(IPOS).find(x => x.ticker === sym);
  const name = us ? q.n : (LIVE.names[sym] || (own ? own.name : sym));
  const last = us ? q.p : q.l, pc = us ? q.pc : q.p, chg = us ? q.c : q.c, cur = t(us ? 'pt.usd' : 'pt.baht');
  /* q.k: DR, ETF or REIT (js/40-market.js). SET keeps DR and ETF quotes under their own product path. */
  const xk = !us && q.k, xpath = xk === 'dr' || xk === 'etf' ? xk : 'stock';
  const link = us ? null : ['https://www.set.or.th/' + (LANG === 'en' ? 'en' : 'th') + '/market/product/' + xpath + '/quote/' + encodeURIComponent(sym) + '/price', t('pt.qSet')];
  const kv = us ? [[t('pt.qPrev'), nf(q.prev), cur]] : xk ? [[t('pt.qPrev'), nf(last - chg), cur], [t('pt.qVal'), q.v ? nf(q.v, 0) : '–', q.v ? t('pt.mBahtU') : '']] : [['P/E', q.pe ? nf(q.pe) : '–', q.pe ? t('pt.timesU') : ''], [t('pt.qDy'), q.dy ? nf(q.dy) : '–', q.dy ? t('pt.pctYr') : ''], [t('pt.qVal'), q.v ? nf(q.v, 0) : '–', q.v ? t('pt.mBahtU') : '']];
  return pageTop(sym, xk ? t('mk.tab.' + xk) : t(us ? 'pt.qUS' : 'pt.qTH')) + `
    <div class="pthero"><span>${esc(name)}${!us && q.sec ? ` · ${t('pt.qSec', {s:SEC_TH.includes(q.sec) ? t('pt.sec.' + q.sec) : esc(q.sec)})}` : ''}</span><b class="num">${nf(last)}<small> ${cur}</small></b>
      <p class="small" style="margin:4px 0 0">${chgHTML(pc)} <span class="muted">${q.short ? '≈' : ''}${chg > 0 ? '+' : ''}${t('pt.qChg', {n:nf(chg), c:cur})}</span></p>
      <p class="small muted" style="margin:2px 0 0">${us ? (q.sim === false ? t('pt.qUsReal', {d:LIVE.usAsof}) : t('pt.qMock')) : (typeof priceNote === 'function' ? priceNote(sym) : t('pt.qMock'))}</p></div>
    <div class="kv" style="margin:14px 16px 0;grid-template-columns:repeat(${kv.length},minmax(0,1fr))">${kv.map(([l, v, u]) => `<div><span>${l}</span><b class="num">${v} <small>${u}</small></b></div>`).join('')}</div>
    ${xk ? `<div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">${t('xa.' + xk + '.what')}</h3><p>${t('xa.' + xk + '.body')}</p>
      <ul class="list"><li>${t('xa.' + xk + '.p1')}</li><li>${t('xa.' + xk + '.risk')}</li></ul></div>` : us ? '' : `<div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">${t('pt.qMeanT')}</h3><ul class="list">
      <li><b>P/E</b> ${t('pt.qPe1')}${q.pe ? t('pt.qPe2', {n:nf(q.pe), y:nf(q.pe, 0)}) : ''} ${t('pt.qPe3')}</li>
      <li><b>${t('pt.qDy')}</b> ${t('pt.qDyBody')}</li>
      <li><b>${t('pt.qVal')}</b> ${t('pt.qValBody')}</li></ul></div>`}
    <div class="card about" style="margin:12px 16px 0"><p style="margin:0">${xk ? t('xa.noCard') : t('pt.qNoCard')}${us ? t('pt.qNoUS') : ''}</p>
      ${link ? `<a class="ghostbtn" href="${link[0]}" target="_blank" rel="noopener" style="margin-top:10px;text-decoration:none">${link[1]} ${EXT_SVG}</a>` : ''}</div>
    <p class="disclaimer">${t('pt.learnOnly')}</p>`;
}
const PORT_SCREENS = {quote:quoteScreen, bond:bondScreen, port:portScreen, tx:txScreen, fundbuy:() => fundBuyScreen(FUNDS[state.fund]), goldbuy:goldBuyScreen, quiz:quizScreen, journal:journalScreen, open:openScreen, compare:compareScreen, share:() => shareScreen(IPOS[state.ipo])};
function bindPort(app){
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => fn(b, e)));
  on('[data-goback]', goBack);
  on('[data-quote]', b => go({screen:'quote', quote:b.dataset.quote, qm:b.dataset.qm, back:{screen:state.screen, mt:state.mt, sf:state.sf}}));
  on('[data-pnstep]', b => go({...STEPS[+b.dataset.pnstep].go}));
  on('[data-bond]', b => go({screen:'bond', bond:b.dataset.bond, back:{screen:'market', mt:'bond'}}));
  on('[data-pt]', b => { state.pt = b.dataset.pt; rerender(); });
  on('[data-ashide]', () => { asToggleHide(); rerender(true); });
  on('[data-assort]', () => { state.asSort = state.asSort === 'pl' ? 'value' : 'pl'; rerender(true); });
  on('[data-gotax]', () => go({screen:'funds', fv:'tax'}));
  on('[data-txf]', b => { state.txf = b.dataset.txf; rerender(true); });
  on('[data-goport]', b => go({screen:'port', pt:b.dataset.goport, back:null}));
  on('[data-pf-topup]', () => go({screen:'profile', pf:'topup'}));
  on('[data-gotx]', () => go({screen:'tx', txf:'all', back:{screen:state.screen, pf:state.pf}}));
  on('[data-mkt]', b => go({screen:'market', mt:b.dataset.mkt}));
  on('[data-watchs]', b => { toggleWatchS(b.dataset.watchs); rerender(true); });
  on('[data-compare]', b => go({screen:'compare', cmpA:b.dataset.compare, cmpB:null, back:{screen:'ipo', ipo:b.dataset.compare, tab:state.tab}}));
  on('[data-share]', b => go({screen:'share', ipo:b.dataset.share, back:{screen:'ipo', ipo:b.dataset.share, tab:state.tab}}));
  on('[data-savepng]', () => savePNG(IPOS[state.ipo], false));
  on('[data-sharepng]', () => savePNG(IPOS[state.ipo], true));
  if (state.screen === 'share') showStoryPreview(IPOS[state.ipo]);
  on('[data-buyfund]', b => startBuy({screen:'fundbuy', fund:b.dataset.buyfund, famt:null, fdone:0, back:{screen:'fund', fund:b.dataset.buyfund}}));
  on('[data-buygold]', () => startBuy({screen:'goldbuy', gamt:null, gdone:null, back:{screen:'market', mt:'gold'}}));
  on('[data-more]', (b) => { const el = document.getElementById(b.dataset.more); if (!el) return; const open = el.classList.toggle('open'); b.setAttribute('aria-expanded', open); b.textContent = t(open ? 'pt.less' : 'pt.readFull'); });
  on('[data-pathhide]', () => { LS.set('trinity.path.v1', 'done'); rerender(true); });
  on('[data-pathdone]', () => LS.set('trinity.path.v1', 'done'));
  if (state.screen === 'ipo') noteRecent(state.ipo);
  on('[data-wamt]', b => { state.wamt = +b.dataset.wamt; rerender(true); });
  const wa = document.getElementById('wamt'), wd = document.getElementById('dowd');
  if (wa) wa.addEventListener('input', () => {
    const max = Math.floor(walletState().bal), v = Math.round(Number(wa.value)), ok = v >= 1 && v <= max; state.wamt = v;
    wd.disabled = !ok; wd.textContent = wdLabel(ok ? v : 0);
    const h = document.getElementById('wamthint'); h.textContent = wdMsg(v, max); if (ok) h.removeAttribute('role'); else h.setAttribute('role', 'alert');
    wa.closest('.amtinput').classList.toggle('bad', !ok); if (ok) wa.removeAttribute('aria-invalid'); else wa.setAttribute('aria-invalid', 'true');
    document.getElementById('wafter').textContent = '฿ ' + nf(walletState().bal - (ok ? v : 0));
    app.querySelectorAll('[data-wamt]').forEach(q => q.setAttribute('aria-pressed', String(+q.dataset.wamt === v)));
  });
  if (wa) wa.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); wd.click(); } });
  if (wd) wd.addEventListener('click', () => {
    const w = walletState(), v = Math.round(state.wamt ?? Math.min(1000, Math.floor(w.bal)));
    if (!(v >= 1 && v <= Math.floor(w.bal))) return;
    w.bal = Math.round((w.bal - v) * 100) / 100; w.tx.unshift({d:todayISO(), k:'wd', a:v, m:t('pt.wdTx')}); w.tx = w.tx.slice(0, 50); saveWallet();
    state.wamt = null; go({pf:'wddone'}, {replace:true});
  });
  on('[data-icweb]', () => window.open(IC_URL, '_blank', 'noopener'));
  on('[data-goopen]', () => go({screen:'open', back:{screen:state.screen, pf:state.pf}}));
  on('[data-gojournal]', () => go({screen:'journal', jdemo:false, back:{screen:state.screen, pf:state.pf}}));
  on('[data-jump]', b => { const el = document.getElementById(b.dataset.jump); if (el) el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); });
  on('[data-gocmp]', b => go({screen:'compare', cmpA:b.dataset.gocmp, cmpB:null, back:{screen:'home'}}));
  const bt = document.getElementById('bntrack');
  if (bt){
    const dots = [...app.querySelectorAll('[data-bn]')];
    dots.forEach(d => d.addEventListener('click', () => bt.scrollTo({left:+d.dataset.bn * bt.clientWidth, behavior:'smooth'})));
    bt.addEventListener('scroll', () => { const i = Math.round(bt.scrollLeft / bt.clientWidth); dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i))); }, {passive:true});
  }
  on('[data-goquiz]', () => go({screen:'quiz', qi:0, qa:null, qord:null, quizNext:null, back:{screen:state.screen, pf:state.pf}}));
  on('[data-jdemo]', () => { state.jdemo = true; rerender(true); });
  on('[data-jans]', b => { const j = journal(); j[+b.dataset.jans].ans = b.dataset.v; saveJournal(); rerender(true); toast(t(b.dataset.v === 'yes' ? 'pt.jSavedKeep' : 'pt.jSavedLook')); });
  on('[data-qa]', b => { state.qa = +b.dataset.qa; rerender(true); });
  on('[data-qrestart]', () => { state.qi = 0; state.qa = null; state.qord = quizOrder(); rerender(); });
  on('[data-qnext]', () => { state.qi = (state.qi || 0) + 1; state.qa = null; if (state.qi >= QUIZ.length) LS.set('trinity.quiz.v1', true); rerender(); });
  on('[data-quizgo]', () => { const n = state.quizNext; state.quizNext = null; NAV.mode = n ? 'replace' : null; if (n && n.buyStock) openBuy(n.id, n.from, n.reel, 'l'); else if (n) go(n); else goBack(); });
  const sel = document.getElementById('cmpsel'); if (sel) sel.addEventListener('change', () => { state.cmpB = sel.value; rerender(true); });
  if (state.screen === 'fundbuy') bindFundBuy(app);
  if (state.screen === 'goldbuy') bindGoldBuy(app);
}
/* every first simulated buy goes through the 3-question quiz first */
function startBuy(next){
  if (!quizPassed()){ go({screen:'quiz', qi:0, qa:null, qord:null, quizNext:next, back:next.back}); return; }
  go(next);
}
