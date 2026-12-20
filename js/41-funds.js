/* Funds page, mixed layout: goal cards (brands you use / cut tax this year / start with 500 /
   park money / all), the tax calculator only under the tax goal, and a compact comparison table:
   risk bar, what the fund holds in plain words, 1-year return ("–" when we have none), yearly fee.
   Closed funds are hidden by default; sorted by risk, low first. Data helpers first (tests/funds2.test.js). */
const FD_GOALS = ['brand', 'tax', 'easy', 'term', 'all'];
/* the old kind chips used other names: keep links like {fv:'general'} working */
const fdGoalOf = fv => FD_GOALS.includes(fv) ? fv : fv === 'general' ? 'all' : 'brand';

/* days from today until 31 Dec of the same year, counting today (19 Dec -> 13) */
function fdDaysLeft(iso){
  const d = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z'), end = Date.parse(String(iso).slice(0, 4) + '-12-31T00:00:00Z');
  return Number.isFinite(d) && Number.isFinite(end) ? Math.max(0, Math.round((end - d) / 864e5) + 1) : 0;
}
/* the biggest holding in the factsheet, as a plain word and a percent */
const FD_WORDS = [[/ตราสารทุน|หุ้น/, 'stock'], [/ตราสารหนี้|พันธบัตร|หุ้นกู้|ตั๋ว/, 'bond'], [/เงินฝาก/, 'cash'], [/ทองคำ/, 'gold'], [/หน่วยลงทุน|กองทุน/, 'fund']];
function fdHolds(fact){
  const items = fact && fact.alloc && Array.isArray(fact.alloc.items) ? fact.alloc.items.filter(([, p]) => p > 0) : [];
  if (!items.length) return null;
  const [label, pct] = items.slice().sort((a, b) => b[1] - a[1])[0];
  const w = FD_WORDS.find(([re]) => re.test(label));
  return {k:w ? w[1] : 'other', label, pct:Math.min(100, Math.round(pct))};
}
const fdFee = fact => fact && fact.fees && fact.fees.total && Number.isFinite(fact.fees.total.actual) ? fact.fees.total.actual : null;
const fdRet = snap => snap && Number.isFinite(snap.ret1yNav) ? snap.ret1yNav : null;

/* sort: risk low -> high, return high -> low, fee low -> high; funds without the number go last */
function fdSort(ids, by, info){
  const val = id => { const x = info[id] || {}; return by === 'ret' ? x.ret : by === 'fee' ? x.fee : x.risk; };
  const dir = by === 'ret' ? -1 : 1;
  return ids.slice().sort((a, b) => {
    const va = val(a), vb = val(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    return (va - vb) * dir;
  });
}
/* index funds and tax funds that hold the brands you use; most of your brands first */
function fdBrandFunds(funds, indexes, mine){
  const set = new Set(mine || []);
  return Object.keys(funds).filter(id => funds[id].index && indexes[funds[id].index])
    .map(id => ({id, hits:indexes[funds[id].index].stocks.filter(s => set.has(s))}))
    .sort((a, b) => b.hits.length - a.hits.length || (funds[a.id].risk || 9) - (funds[b.id].risk || 9));
}

function fdMine(){
  const ob = typeof obGet === 'function' ? obGet().brands : [];
  const rec = typeof recentIds === 'function' ? recentIds() : [];
  return [...new Set([...(state.watchS || []), ...rec, ...ob])].filter(id => IPOS[id]);
}
function fdIds(goal){
  const all = Object.keys(FUNDS);
  if (goal === 'brand') return fdBrandFunds(FUNDS, INDEXES, fdMine()).map(x => x.id);
  if (goal === 'tax') return typeof taxFunds === 'function' ? taxFunds() : all.filter(id => FUNDS[id].type === 'tax');
  if (goal === 'easy') return all.filter(id => FUNDS[id].min > 0 && FUNDS[id].min <= 500);
  if (goal === 'term') return all.filter(id => FUNDS[id].type === 'term');
  return all;
}
const fdOpen = id => { const s = fundStatus(FUNDS[id]); return !s || s.s !== 'closed'; };
function fdInfo(ids){
  const facts = typeof FACTS !== 'undefined' && FACTS ? FACTS.funds || {} : {};
  const snap = typeof SECF_SNAP !== 'undefined' ? SECF_SNAP : {};
  const o = {};
  ids.forEach(id => { const f = facts[id]; o[id] = {risk:FUNDS[id].risk || (f && f.risk) || null, ret:fdRet(snap[id]), fee:fdFee(f), holds:fdHolds(f)}; });
  return o;
}
function fdRiskBar(r){
  const lv = !r ? 'na' : r <= 4 ? 'lo' : r <= 6 ? 'mid' : 'hi';
  return `<span class="fdrisk ${lv}" aria-label="${r ? t('fd2.riskAria', {n:r}) : t('fd2.riskNa')}"><span class="fdr-bar" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<i${r && i <= r ? ' class="on"' : ''}></i>`).join('')}</span><b class="num">${r || '–'}</b></span>`;
}
function fdRowHTML(id, x, mine){
  const f = FUNDS[id], st = fundStatus(f);
  const holds = x.holds ? t('fd2.holds.' + x.holds.k, {p:x.holds.pct}) : f.index && INDEXES[f.index] ? dl(INDEXES[f.index].plain) : esc(f.tag || f.kind || '');
  const hits = mine && f.index && INDEXES[f.index] ? INDEXES[f.index].stocks.filter(s => mine.includes(s)) : [];
  return `<button type="button" class="fdrow${st && st.s === 'closed' ? ' off' : ''}" data-fund="${id}">
    ${typeof fundLogo === 'function' ? fundLogo(id, 'fd-lg') : ''}<span class="fd-id"><b>${f.code}</b>${f.tax ? `<i class="fd-tag">${f.tax === 'rmf' ? 'RMF' : 'ThaiESG'}</i>` : ''}${st && st.s !== 'closed' ? `<i class="fd-tag soon">${fundShort(f)}</i>` : st ? `<i class="fd-tag off">${t('pz.fClosed')}</i>` : ''}
      <small>${holds}</small>${hits.length ? `<small class="fd-hits">${t('fd2.hits', {b:hits.slice(0, 3).map(s => IPOS[s].brand.split(' · ')[0]).join(', ') + (hits.length > 3 ? ' +' + (hits.length - 3) : '')})}</small>` : ''}</span>
    ${fdRiskBar(x.risk)}
    <span class="fd-ret num ${x.ret > 0 ? 'up' : x.ret < 0 ? 'down' : ''}">${x.ret == null ? '–' : (x.ret > 0 ? '+' : '') + nf(x.ret, 1) + '%'}</span>
    <span class="fd-fee num">${x.fee == null ? '–' : nf(x.fee) + '%'}</span></button>`;
}
function fdGoalCards(goal){
  const left = fdDaysLeft(todayISO());
  const n = g => fdIds(g).filter(fdOpen).length;
  const card = (g, sub) => `<button type="button" class="fgoal g-${g}" data-fv="${g}" aria-pressed="${goal === g}"><b>${t('fd2.goal.' + g)}</b><small>${sub}</small></button>`;
  return `<div class="fgoals" role="group" aria-label="${t('fd2.goalsAria')}">
    ${card('brand', fdMine().length ? t('fd2.goalSub.brandMine', {n:fdMine().length}) : t('fd2.goalSub.brand'))}
    ${card('tax', left ? t('fd2.daysLeft', {n:left}) : t('fd2.goalSub.tax'))}
    ${card('easy', t('fd2.nOpen', {n:n('easy')}))}
    ${card('term', t('fd2.goalSub.term'))}
    ${card('all', t('fd2.nAll', {n:Object.keys(FUNDS).length}))}</div>`;
}
function fdBodyHTML(){
  const goal = fdGoalOf(state.fv), by = ['risk', 'ret', 'fee'].includes(state.fsort) ? state.fsort : 'risk';
  const hide = state.fhide !== false;
  if (typeof FACTS !== 'undefined' && !FACTS && typeof factsLoad === 'function'){
    const p = factsLoad(); if (p && p.then) p.then(() => { if (state.screen === 'funds') rerender(true); });
  }
  const all = fdIds(goal), shown = hide ? all.filter(fdOpen) : all, info = fdInfo(all);
  const mine = goal === 'brand' ? fdMine() : null;
  const ids = mine && mine.length && by === 'risk' ? shown : fdSort(shown, by, info);   /* brand goal with your brands: most of them first */
  const closedN = all.length - all.filter(fdOpen).length;
  const rows = hide ? ids : [...ids.filter(fdOpen), ...ids.filter(x => !fdOpen(x))];   /* closed funds, when shown, go last */
  return `${fdGoalCards(goal)}
    <div class="sec-title"><h2>${t('fd2.head.' + goal)}</h2><em>${t('fd.nFunds', {n:ids.length})}</em></div>
    <p class="ftintro">${t('fd2.intro.' + goal, {n:fdDaysLeft(todayISO())})}</p>
    ${goal === 'easy' && typeof startIntroHTML === 'function' ? startIntroHTML() : ''}${goal === 'tax' && typeof taxCalcCard === 'function' ? taxCalcCard() : ''}
    <div class="fdtools"><div class="cats" role="group" aria-label="${t('fd2.sortAria')}">${['risk', 'ret', 'fee'].map(k => `<button type="button" data-fsort="${k}" aria-pressed="${by === k}">${t('fd2.sort.' + k)}</button>`).join('')}</div>
      ${closedN ? `<button type="button" class="fdhide2" data-fhide aria-pressed="${!hide}">${t(hide ? 'fd2.showClosed' : 'fd2.hideClosed2', {n:closedN})}</button>` : ''}</div>
    <div class="fdtab">
      <div class="fdhead" aria-hidden="true"><span>${t('fd2.col.fund')}</span><span>${t('fd2.col.risk')}</span><span>${t('fd2.col.ret')}</span><span>${t('fd2.col.fee')}</span></div>
      ${rows.length ? rows.map(id => fdRowHTML(id, info[id], mine)).join('') : `<p class="ftintro" style="margin:12px">${t('fd2.none')}</p>`}</div>
    <p class="asof" style="margin-top:8px">${t('fd2.src')}</p>
    ${goal === 'all' ? `<div class="sec-title"><h2>${t('fd.whatIx')}</h2><em>${t('fd.whatIxSub')}</em></div>
    <div class="group gloss">${Object.values(INDEXES).map(ix => `<details><summary>${ix.name} <span>${esc(dl(ix.plain))}</span></summary><p>${t('fd.ixReview')} ${ix.stocks.map(s => IPOS[s].ticker).join(', ')}</p></details>`).join('')}</div>` : ''}
    <p class="disclaimer">${goal === 'all' ? (typeof ixAsof === 'function' ? ixAsof() : '') + ' ' + t('fd.ixDisc') + ' ' : ''}${goal === 'all' || goal === 'term' ? t('fd.offerDisc') + ' ' : ''}${t('fd.notAdvice')}</p>`;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-fsort],[data-fhide]') : null;
    if (!el || state.screen !== 'funds') return;
    if (el.dataset.fsort) state.fsort = el.dataset.fsort; else state.fhide = state.fhide === false;
    const app = document.getElementById('app'), y = app.scrollTop;
    rerender(true); app.scrollTop = y;
    const b = app.querySelector(el.dataset.fsort ? `[data-fsort="${state.fsort}"]` : '[data-fhide]'); if (b) b.focus();
  });
}
/* the goal-card row scrolls sideways; touch can swipe it, but a mouse could not (the scrollbar is hidden and the wheel
   only scrolls up and down). With a mouse: the wheel scrolls the row sideways until its end, and the row can be dragged. */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  const row = e => e.target && e.target.closest ? e.target.closest('.fgoals') : null;
  document.addEventListener('wheel', e => {
    const r = row(e); if (!r || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = r.scrollWidth - r.clientWidth;
    if (max <= 0 || (e.deltaY < 0 && r.scrollLeft <= 0) || (e.deltaY > 0 && r.scrollLeft >= max - 1)) return;   /* at an end: let the page scroll */
    r.scrollLeft += e.deltaY; e.preventDefault();
  }, {passive:false});
  let drag = null;
  document.addEventListener('pointerdown', e => { const r = row(e); if (r && e.pointerType === 'mouse' && e.button === 0) drag = {r, x:e.clientX, left:r.scrollLeft, moved:false}; });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) drag.moved = true;
    if (drag.moved){ drag.r.scrollLeft = drag.left - dx; drag.r.classList.add('dragging'); }
  });
  document.addEventListener('pointerup', () => { if (drag && drag.moved){ const r = drag.r; r.classList.remove('dragging'); r.dataset.dragged = '1'; setTimeout(() => { delete r.dataset.dragged; }, 0); } drag = null; });
  /* a drag must not also pick the card under the pointer */
  document.addEventListener('click', e => { const r = row(e); if (r && r.dataset.dragged){ e.stopPropagation(); e.preventDefault(); } }, true);
}
if (typeof rerender === 'function' && typeof document !== 'undefined' && document.getElementById && document.getElementById('app') && state.screen === 'funds') rerender(true);
