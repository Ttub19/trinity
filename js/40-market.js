/* Market page, mixed layout: search (also by brand), index strip, "brands you use" tiles,
   ONE mover list with filter chips, and entry tiles to the gold / bond / stock detail pages
   (those keep their old bodies in 11-market.js). Data helpers first (tests/market2.test.js). */
const MK_KINDS = ['gain', 'lose', 'val', 'div', 'us'];
/* Thai brand words people type, to the names in the data (same list as the home search) */
const MK_ALIAS = [['เซเว่น', '7-eleven'], ['เอไอเอส', 'ais'], ['คาเฟ่อเมซอน', 'café amazon'], ['อเมซอน', 'amazon'], ['กาแฟ', 'café'], ['กสิกร', 'k plus'],
  ['เอ็มเค', 'mk'], ['เซ็นทรัล', 'central'], ['ทรู', 'true'], ['พิซซ่า', 'pizza'], ['บานาน่า', 'banana'], ['เมเจอร์', 'major'], ['แอปเปิล', 'apple'], ['เทสลา', 'tesla']];
const mkNorm = q => MK_ALIAS.reduce((s, [a, b]) => s.replace(a, b), String(q || '').trim().toLowerCase());

/* search Trinity brands, every SET100 name we have, and US stocks. Brands first, at most `max`. */
function mkFind(q, data, max = 8){
  const s = mkNorm(q); if (!s) return [];
  const out = [], seen = new Set();
  const add = r => { if (!seen.has(r.mkt + r.sym)){ seen.add(r.mkt + r.sym); out.push(r); } };
  Object.values(data.ipos).forEach(x => { if ((x.brand + ' ' + x.ticker + ' ' + x.name).toLowerCase().includes(s)) add({sym:x.ticker, mkt:'TH', title:x.brand.split(' · ')[0], open:x.id}); });
  Object.keys(data.th).forEach(sym => { const n = data.names[sym] || ''; if ((sym + ' ' + n).toLowerCase().includes(s)) add({sym, mkt:'TH', title:sym, sub:n}); });
  Object.entries(data.us).forEach(([sym, u]) => { if ((sym + ' ' + (u.n || '')).toLowerCase().includes(s)) add({sym, mkt:'US', title:sym, sub:u.n}); });
  return out.slice(0, max);
}
/* dividend per share from the stock card's latest year ("ปันผลปี 68"), over today's price, in % */
function mkDivYield(ipo, px){
  /* full-year dividend per share only: not a half-year payment, not a total in million baht */
  const kv = (ipo.kv || []).find(([k, , u]) => /^ปันผล(ปี|ทั้งปี|\s*\(เสนอ\))/.test(k) && u === 'บาท');
  const dps = kv ? parseFloat(String(kv[1]).replace(/,/g, '')) : NaN;
  return Number.isFinite(dps) && dps > 0 && px > 0 ? dps / px * 100 : null;
}
/* "brands you use": watched first, then recently opened, else the most traded brands. At most 6. */
function mkMyBrands(watch, recent, popular){
  const ids = [...new Set([...(watch || []), ...(recent || [])])];
  return (ids.length ? ids : popular || []).slice(0, 6);
}
const mkUpDown = ps => ps.reduce((a, p) => (p > 0 ? a.up++ : p < 0 ? a.down++ : a.flat++, a), {up:0, down:0, flat:0});

function mkMoverRows(kind){
  if (kind === 'gain') return LIVE.gain.map(moverRow);
  if (kind === 'lose') return LIVE.lose.map(moverRow);
  if (kind === 'val') return LIVE.val.map(moverRow);
  if (kind === 'us') return Object.entries(LIVE.us).map(([s, u]) => qrow({sym:s, mkt:'US', sub:u.n, p:u.pc, last:u.p, cur:'USD'}));
  return Object.values(IPOS).map(s => { const px = pxOf(s.id); return {s, px, y:mkDivYield(s, px)}; }).filter(r => r.y)
    .sort((a, b) => b.y - a.y).slice(0, 6)
    .map(({s, px, y}) => { const q = LIVE.th[s.ticker] || {}; return qrow({sym:s.ticker, mkt:'TH', title:s.brand.split(' · ')[0], sub:s.ticker, sub2:t('mk2.yield', {y:nf(y, 1)}), p:q.p || 0, last:px, cur:'THB', open:s.id, sim:typeof isStockMock === 'function' ? isStockMock(s.ticker) : true}); });
}
function mkIdxHTML(){
  const items = [];
  const ix = (k, go) => { const i = LIVE.idx[k]; if (i) items.push({k, v:i.l, p:i.p, sim:i.sim !== false && !(state.mdata && state.mdata.mode === 'trinity'), go}); };
  ix('SET', 'th'); ix('SET50', 'th');
  const g = LIVE.gold; if (g) items.push({k:t('mk2.gold'), v:g.barBuy, p:g.barSell ? g.barChgDay / g.barSell * 100 : 0, sim:!!g.sim, go:'gold'});
  const sp = LIVE.usIdx && LIVE.usIdx['S&P 500']; if (sp) items.push({k:'S&P 500', v:sp.p, p:sp.pc, sim:sp.sim !== false, go:'stock:US'});
  return `<div class="mkidx" role="list">${items.map(x => `<button type="button" role="listitem" class="mki" data-mkgo="${x.go}"><span>${esc(x.k)}${x.sim ? ` <i>${t('hm.sim')}</i>` : ''}</span><b class="num">${nf(x.v)}</b>${chgHTML(x.p)}</button>`).join('')}</div>`;
}
function mkBrandsHTML(){
  const pop = typeof popularOwly === 'function' ? popularOwly().map(s => s.id) : Object.keys(IPOS);
  const mine = typeof recentIds === 'function' ? mkMyBrands(state.watchS, recentIds(), pop) : pop.slice(0, 6);
  const own = (state.watchS || []).length || (typeof recentIds === 'function' && recentIds().length);
  const ps = mine.map(id => (LIVE.th[IPOS[id].ticker] || {}).p || 0), ud = mkUpDown(ps);
  return `<div class="sec-title"><h2>${t(own ? 'mk2.mine' : 'mk2.popular')}</h2><em>${t('mk2.upDown', ud)}</em></div>
    <div class="mkbrands">${mine.map((id, i) => { const s = IPOS[id], p = ps[i]; return `<button type="button" data-open="${id}"><b>${esc(s.brand.split(' · ')[0])}</b><small>${s.ticker}</small>${chgHTML(p)}</button>`; }).join('')}</div>`;
}
function mkOverviewHTML(){
  const k = MK_KINDS.includes(state.mmv) ? state.mmv : 'gain';
  const closing = Object.keys(FUNDS).filter(id => { const s = fundStatus(FUNDS[id]); return s && s.s === 'open' && s.left <= 3; }).sort((a, b) => FUNDS[a].to.localeCompare(FUNDS[b].to)).slice(0, 3);
  const tile = (go, ic, title, sub) => `<button type="button" class="mkentry" data-mkgo="${go}"><span class="mke-ic" aria-hidden="true">${ic}</span><b>${title}</b><small>${sub}</small></button>`;
  return `<div class="mksearch"><div class="search"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12.3 12.3L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="mfind" type="search" placeholder="${t('mk2.searchPh')}" aria-label="${t('mk2.searchAria')}" autocomplete="off" aria-controls="mfres"></div>
      <div class="slist mfres" id="mfres" aria-live="polite" hidden></div></div>
    ${mkIdxHTML()}
    ${mkBrandsHTML()}
    <div class="sec-title"><h2>${t('mk2.movers')}</h2><em>${k === 'div' ? t('mk2.divSub') : k === 'us' ? (LIVE.usAsof || '') : t('mk.inSet100Sub')}</em></div>
    <div class="cats mkchips" role="group" aria-label="${t('mk2.movers')}">${MK_KINDS.map(x => `<button type="button" data-mmv="${x}" aria-pressed="${k === x}">${t('mk2.k.' + x)}</button>`).join('')}</div>
    <div class="slist">${mkMoverRows(k).join('')}</div>
    <p class="asof" style="margin-top:8px">${typeof srcLine === 'function' ? srcLine() : ''}</p>
    <div class="sec-title"><h2>${t('mk2.more')}</h2></div>
    <div class="mkentries">
      ${tile('gold', '◆', t('mk.tab.gold'), LIVE.gold && LIVE.gold.sim ? t('mk2.goldSim') : t('mk2.goldSub'))}
      ${tile('bond', '%', t('mk.tab.bond'), t('mk2.bondSub'))}
      ${tile('stock:US', '$', t('mk2.us'), t('mk2.usSub'))}
      ${tile('th', '▤', t('mk2.thAll'), t('mk2.thAllSub'))}
    </div>
    ${closing.length ? `<div class="sec-title"><h2>${t('mk.closing')}</h2><em>${t('mk.closingSub')}</em></div><div class="slist">${closing.map(fundRow).join('')}</div>` : ''}`;
}
/* detail pages (th / gold / bond / stock) get a back bar to the overview instead of the old tabs */
function mkDetailBar(mt){
  return `<div class="topbar mkback"><button class="back" type="button" data-mt="rec" aria-label="${t('mk2.back')}">${BACK_SVG}</button><b class="pftitle">${mt === 'stock' && state.sf === 'US' ? t('mk2.us') : mt === 'th' ? t('mk2.thAll') : t('mk.tab.' + mt)}</b><span></span></div>`;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-mkgo],[data-mmv]') : null;
    if (!el || state.screen !== 'market') return;
    if (el.dataset.mmv){ state.mmv = el.dataset.mmv; const app = document.getElementById('app'), y = app.scrollTop; rerender(true); app.scrollTop = y; const b = app.querySelector(`[data-mmv="${state.mmv}"]`); if (b) b.focus(); return; }
    const [mt, sf] = el.dataset.mkgo.split(':');
    state.mt = mt; if (sf) state.sf = sf; else if (mt === 'stock') state.sf = 'all';
    rerender(); document.getElementById('app').scrollTop = 0;
  });
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'mfind') return;
    const box = document.getElementById('mfres'); if (!box) return;
    const hits = mkFind(e.target.value, {ipos:IPOS, th:LIVE.th, names:LIVE.names || {}, us:LIVE.us || {}});
    if (!e.target.value.trim()){ box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = hits.length ? hits.map(h => {
      if (h.mkt === 'US'){ const u = LIVE.us[h.sym]; return qrow({sym:h.sym, mkt:'US', sub:u.n, p:u.pc, last:u.p, cur:'USD'}); }
      const q = LIVE.th[h.sym] || {}, own = h.open ? IPOS[h.open] : null;
      return qrow({sym:h.sym, mkt:'TH', title:h.title, sub:own ? h.sym : h.sub || t('mk.inSet100'), p:q.p || 0, last:q.l || (own ? own.simPrice : 0), cur:'THB', open:h.open || null});
    }).join('') : `<p class="asof" style="margin:8px 4px">${t('ap.noHit')}</p>`;
    /* rows are drawn after bind(): wire their taps here */
    box.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => go({screen:'ipo', ipo:b.dataset.open, tab:'summary'})));
    box.querySelectorAll('[data-quote]').forEach(b => b.addEventListener('click', () => go({screen:'quote', quote:b.dataset.quote, qm:b.dataset.qm, back:{screen:'market', mt:state.mt, sf:state.sf}})));
  });
}
/* 19-app.js draws the first screen before this file loads */
if (typeof rerender === 'function' && typeof document !== 'undefined' && document.getElementById && document.getElementById('app') && state.screen === 'market') rerender(true);
