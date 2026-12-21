/* Home page pieces (mixed layout): balance pill, one-line beginner path, 2-column brand cards with
   "show 6 more", clip + word-of-the-day cards, and the project notes folded at the bottom.
   Data helpers first (tested in tests/home.test.js), then HTML, then the clicks. */
const HM_FIRST = 6;

/* brands the visitor picked at the start come first, then the rest in the list order */
function hmOrder(ids, picked){
  const p = [...new Set((picked || []).filter(id => ids.includes(id)))];
  return [...p, ...ids.filter(id => !p.includes(id))];
}
/* only the first 6 show while nothing is searched or filtered and "show more" is closed */
const hmCollapsed = (q, cat, all) => !q && (cat || 'all') === 'all' && !all;
/* word of the day: same word all day, next word tomorrow; `step` is "show another word" taps */
function hmWordIdx(iso, n, step){
  const d = Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z');
  const day = Number.isFinite(d) ? Math.floor(d / 864e5) : 0;
  return n ? (((day + (step || 0)) % n) + n) % n : 0;
}
/* beginner path as one line: how many of 3 steps are done and which one is next */
function hmPath(quiz, buys){
  const n = Math.min(3, Math.max(0, buys | 0));
  const done = (quiz ? 1 : 0) + (n >= 3 ? 1 : 0);
  const next = !quiz ? 'quiz' : n < 3 ? 'buy' : 'open';
  return {done, next, n, pct:Math.round(done / 3 * 100)};
}

/* last month of closes as a small line with a fading fill under it, green when the month ended up, red when down;
   '' without history. The gradient id is per ticker: a ticker shows once per list. */
function hmSpark(sym){
  const h = (typeof LIVE !== 'undefined' && LIVE.hist && LIVE.hist[sym]) || [];
  const v = h.slice(-22).map(x => x.v).filter(Number.isFinite);
  if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1, W = 72, H = 28, id = 'hs-' + sym.replace(/\W/g, '');
  const pts = v.map((x, i) => `${(i / (v.length - 1) * W).toFixed(1)},${(H - 2 - (x - lo) / r * (H - 6)).toFixed(1)}`).join(' ');
  return `<svg class="ht-spark ${v[v.length - 1] >= v[0] ? 'up' : 'down'}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">`
    + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`
    + `<polygon points="0,${H} ${pts} ${W},${H}" fill="url(#${id})"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
/* one stock per row (home brand list and the market's popular brands):
   logo | name, ticker and category, then the check result | month line | price over change */
function hmTileHTML(id){
  const s = IPOS[id], q = LIVE.th[s.ticker], n = foundCount(s), crit = Object.values(s.checks).includes('crit');
  const lv = n === 0 ? 'ok' : crit ? 'crit' : 'warn';
  const sim = !q || (typeof isStockMock === 'function' ? isStockMock(s.ticker) : true);
  const px = q ? q.l : s.simPrice, p = q ? q.p : 0;
  const dir = p > 0 ? 'up' : p < 0 ? 'down' : '';
  const name = s.brand.split(' · ')[0];
  return `<button class="htile" type="button" data-open="${id}" data-cat="${s.cat}" data-find="${esc((s.brand + ' ' + s.ticker + ' ' + s.name).toLowerCase())}">
    ${typeof stockLogo === 'function' ? stockLogo(id, 'ht-av') : `<span class="ht-av c-${s.cat}" aria-hidden="true">${esc([...name][0] || '')}</span>`}
    <span class="ht-top"><b>${esc(name)}</b><small>${s.ticker} · ${t('cat.' + s.cat)}${sim ? ` · <i class="ht-sim">${t('hm.sim')}</i>` : ''}</small></span>
    ${hmSpark(s.ticker)}
    <span class="ht-px"><span class="num">${nf(px)}</span><em class="chg ${dir} num">${p > 0 ? '▲' : p < 0 ? '▼' : '–'} ${nf(Math.abs(p))}%</em></span>
    <span class="sgn ${lv}">${SGN_ICON[lv]}${n ? t('sgn.know', {n}) : okLabel(s)}<span class="sr-only"> ${lv === 'ok' ? t('sgn.okLong') : lv === 'crit' ? t('sgn.crit') : t('sgn.warn')}</span></span></button>`;
}
function hmBrandsHTML(){
  const ids = hmOrder(Object.keys(IPOS), typeof obGet === 'function' ? obGet().brands : []);
  const more = ids.length - HM_FIRST;
  return `<div class="hgrid" id="stocklist">${ids.map((id, i) => hmTileHTML(id).replace('<button class="htile"', `<button class="htile"${i >= HM_FIRST && !state.hmAll ? ' hidden' : ''}`)).join('')}</div>
    ${more > 0 ? `<button type="button" class="hmore" data-hmore aria-expanded="${!!state.hmAll}" aria-controls="stocklist">${state.hmAll ? t('hm.less') : t('hm.more', {n:more})}</button>` : ''}`;
}
/* Owly's pick: the first brand (picked ones first) that passed all 6 checks, else the one with the fewest findings */
function hmPickId(ids){
  return ids.find(x => foundCount(IPOS[x]) === 0) || ids.slice().sort((a, b) => foundCount(IPOS[a]) - foundCount(IPOS[b]))[0] || null;
}
function hmPickHTML(){
  const id = hmPickId(hmOrder(Object.keys(IPOS), typeof obGet === 'function' ? obGet().brands : []));
  if (!id) return '';
  const s = IPOS[id], n = foundCount(s);
  return `<button type="button" class="hm-pick" data-open="${id}"><img src="${OWL}" alt="" width="52" height="52">
    <span><small>${t('hm.pickK')}</small><b>${t(n ? 'hm.pickWarn' : 'hm.pickOk', {b:esc(s.brand.split(' · ')[0]), n, k:passCount(s)})}</b></span>${CHEV}</button>`;
}
function hmPathHTML(){
  if (LS.get('trinity.path.v1', '') === 'done' || typeof quizPassed !== 'function') return '';
  const p = hmPath(quizPassed(), buyCount());
  const cta = p.next === 'quiz' ? 'data-goquiz' : p.next === 'buy' ? 'data-jump="stocklist"' : 'data-goopen data-pathdone';
  return `<section class="hpath" aria-labelledby="hp-h">
    <div class="hp-top"><h2 id="hp-h">${t('path.title')}</h2><span class="num">${p.done} / 3</span><button type="button" class="path-x" data-pathhide aria-label="${t('path.hide')}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
    <div class="hp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${p.done}" aria-label="${t('path.title')}"><i style="width:${Math.max(4, p.pct)}%"></i></div>
    <button type="button" class="hp-next" ${cta}><span><small>${t('hm.next')}</small><b>${t('hm.next.' + p.next, {n:p.n})}</b></span>${CHEV}</button></section>`;
}
function hmCardsHTML(){
  const list = LANG === 'en' && typeof GLOSS_EN !== 'undefined' ? GLOSS_EN : GLOSS;
  const i = hmWordIdx(todayISO(), list.length, state.hmWord || 0), [term, hint, body] = list[i];
  const lines = body.split('\n').map(l => { const k = l.indexOf(':'); return k > 0 && k < 14 ? `<p><b>${esc(l.slice(0, k))}</b> ${esc(l.slice(k + 1).trim())}</p>` : `<p>${esc(l)}</p>`; }).join('');
  return `<div class="hcards">
      <button type="button" class="hcard hc-clip" data-reelof="news-intro"><small>${t('hm.clipK')}</small><b>${t('hm.clipT')}</b><span>${t('hm.clipD')}</span><img src="${OWL}" alt="" width="44" height="44"></button>
      <button type="button" class="hcard hc-word" data-hword aria-expanded="${!!state.hmWordOpen}" aria-controls="hword"><small>${t('hm.wordK')}</small><b>${esc(term)}</b><span>${esc(hint)}</span></button>
    </div>
    <div class="hword" id="hword"${state.hmWordOpen ? '' : ' hidden'}><h3>${esc(term)} <span>${esc(hint)}</span></h3>${lines}
      <button type="button" class="ghostbtn" data-hwordnext>${t('hm.wordNext')}</button></div>`;
}
function hmNotesHTML(){
  return typeof projectNotesHTML === 'function' ? `<details class="hnotes"><summary>${t('hm.about')}${SMALL_CHEV}</summary>${projectNotesHTML()}</details>` : '';
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-hmore],[data-hword],[data-hwordnext]') : null;
    if (!el || state.screen !== 'home') return;
    if (el.hasAttribute('data-hmore')){
      state.hmAll = !state.hmAll;
      const app = document.getElementById('app'), y = app.scrollTop;
      rerender(true); app.scrollTop = y;
      const b = app.querySelector('[data-hmore]'); if (b) b.focus();
    } else if (el.hasAttribute('data-hword')){
      state.hmWordOpen = !state.hmWordOpen;
      const app = document.getElementById('app'), y = app.scrollTop;
      rerender(true); app.scrollTop = y;
      const b = app.querySelector('[data-hword]'); if (b) b.focus();
    } else {
      state.hmWord = (state.hmWord || 0) + 1;
      const app = document.getElementById('app'), y = app.scrollTop;
      rerender(true); app.scrollTop = y;
      const b = app.querySelector('[data-hwordnext]'); if (b) b.focus();
    }
  });
}
/* 19-app.js draws the first screen before this file loads: draw home again now that its pieces exist */
if (typeof rerender === 'function' && typeof document !== 'undefined' && document.getElementById && document.getElementById('app') && state.screen === 'home') rerender(true);
