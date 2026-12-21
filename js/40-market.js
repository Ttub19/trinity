/* Market page, mixed layout: search (also by brand), index strip, "brands you use" tiles,
   ONE mover list with filter chips, and entry tiles to the gold / bond / stock detail pages
   (those keep their old bodies in 11-market.js). Data helpers first (tests/market2.test.js). */
const MK_KINDS = ['gain', 'lose', 'val', 'div', 'us'];
/* Thai brand words people type, to the names in the data (same list as the home search) */
const MK_ALIAS = [['เซเว่น', '7-eleven'], ['เอไอเอส', 'ais'], ['คาเฟ่อเมซอน', 'café amazon'], ['อเมซอน', 'amazon'], ['กาแฟ', 'café'], ['กสิกร', 'k plus'],
  ['เอ็มเค', 'mk'], ['เซ็นทรัล', 'central'], ['ทรู', 'true'], ['พิซซ่า', 'pizza'], ['บานาน่า', 'banana'], ['เมเจอร์', 'major'], ['แอปเปิล', 'apple'], ['เทสลา', 'tesla']];
const mkNorm = q => MK_ALIAS.reduce((s, [a, b]) => s.replace(a, b), String(q || '').trim().toLowerCase());

/* topic words: "การเงิน" finds the banks, "เดินทาง" the airport, airline and hotel stocks.
   sec = SET sector of a Thai stock (LIVE.th[].sec), k = DR / ETF / REIT kind, cat = brand group of a Trinity card, us = US tickers. */
const MK_TOPICS = [
  {w:['การเงิน', 'ธนาคาร', 'แบงก์', 'แบงค์', 'เงินฝาก', 'สินเชื่อ', 'finance', 'bank'], sec:['BANK']},
  {w:['เดินทาง', 'ท่องเที่ยว', 'เที่ยว', 'โรงแรม', 'สนามบิน', 'สายการบิน', 'เครื่องบิน', 'บิน', 'travel', 'tourism', 'hotel', 'airline', 'airport'], sec:['TOURISM', 'TRANS']},
  {w:['อาหาร', 'กิน', 'ร้านอาหาร', 'เครื่องดื่ม', 'ดื่ม', 'food', 'drink'], sec:['FOOD'], cat:['food']},
  {w:['ช้อป', 'ช็อป', 'ห้าง', 'ค้าปลีก', 'ร้านค้า', 'shop', 'retail'], sec:['COMM'], cat:['shop']},
  {w:['มือถือ', 'เน็ต', 'อินเทอร์เน็ต', 'สื่อสาร', 'เทคโนโลยี', 'เทค', 'ไอที', 'tech', 'mobile', 'internet'], sec:['ICT'], cat:['tech'], sym:['COM7', 'AAPL80', 'NVDA80', 'MSFT80', 'TENCENT80', 'XIAOMI80'], us:['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'META', 'AMZN']},
  {w:['พลังงาน', 'น้ำมัน', 'ไฟฟ้า', 'ปั๊ม', 'energy', 'oil', 'power'], sec:['ENERG']},
  {w:['สุขภาพ', 'โรงพยาบาล', 'หมอ', 'health', 'hospital'], sec:['HELTH']},
  {w:['บันเทิง', 'หนัง', 'โรงหนัง', 'ดูหนัง', 'movie', 'cinema'], sec:['MEDIA']},
  {w:['อสังหา', 'ค่าเช่า', 'รีท', 'reit', 'property'], k:['reit']},
  {w:['ต่างประเทศ', 'หุ้นนอก', 'หุ้นต่างประเทศ', 'อเมริกา', 'สหรัฐ', 'foreign'], k:['dr'], us:['AAPL', 'NVDA', 'MSFT', 'TSLA', 'GOOGL', 'AMZN', 'META']},
  {w:['ดัชนี', 'etf', 'กองทุน', 'index'], k:['etf']},
  {w:['ทอง', 'gold'], sym:['GLD']},
  {w:['รถยนต์', 'รถไฟฟ้า', 'รถ ev', 'ev', 'car'], sym:['TSLA80'], us:['TSLA']}
];
/* the topics a query names: the query is a topic word, the start of one (2+ letters), or contains one */
function mkTopics(q){
  const s = String(q || '').trim().toLowerCase(); if (s.length < 2) return [];
  return MK_TOPICS.filter(tp => tp.w.some(w => w === s || w.startsWith(s) || (w.length >= 3 && s.includes(w))));
}
/* search Trinity brands, every SET100 name we have, and US stocks; then whole topics ("การเงิน" → banks).
   Name matches first, then topic matches, Trinity cards before plain quotes; at most `max`. */
function mkFind(q, data, max = 8){
  const s = mkNorm(q); if (!s) return [];
  const out = [], seen = new Set();
  const add = r => { if (!seen.has(r.mkt + r.sym)){ seen.add(r.mkt + r.sym); out.push(r); } };
  const card = x => ({sym:x.ticker, mkt:'TH', title:x.brand.split(' · ')[0], open:x.id});
  Object.values(data.ipos).forEach(x => { if ((x.brand + ' ' + x.ticker + ' ' + x.name).toLowerCase().includes(s)) add(card(x)); });
  Object.keys(data.th).forEach(sym => { const n = data.names[sym] || ''; if ((sym + ' ' + n).toLowerCase().includes(s)) add({sym, mkt:'TH', title:sym, sub:n}); });
  Object.entries(data.us).forEach(([sym, u]) => { if ((sym + ' ' + (u.n || '')).toLowerCase().includes(s)) add({sym, mkt:'US', title:sym, sub:u.n}); });
  mkTopics(q).forEach(tp => {
    const inTopic = sym => { const x = data.th[sym] || {}; return (tp.sec || []).includes(x.sec) || (tp.k || []).includes(x.k) || (tp.sym || []).includes(sym); };
    const ipos = Object.values(data.ipos);
    ipos.filter(x => (tp.cat || []).includes(x.cat) || inTopic(x.ticker)).forEach(x => add(card(x)));
    Object.keys(data.th).filter(inTopic).forEach(sym => { if (!ipos.some(x => x.ticker === sym)) add({sym, mkt:'TH', title:sym, sub:data.names[sym] || ''}); });
    (tp.us || []).forEach(sym => { const u = data.us[sym]; if (u) add({sym, mkt:'US', title:sym, sub:u.n}); });
  });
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
    <div class="hgrid mkbrands">${mine.map(hmTileHTML).join('')}</div>`;
}
/* search and index row: they sit in the page's colour block (11-market.js) */
function mkTopHTML(){
  return `<div class="mksearch"><div class="search"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12.3 12.3L16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="mfind" type="search" placeholder="${t('mk2.searchPh')}" aria-label="${t('mk2.searchAria')}" autocomplete="off" aria-controls="mfres"></div>
      <div class="slist mfres" id="mfres" aria-live="polite" hidden></div></div>
    ${mkIdxHTML()}`;
}
/* brand groups as cards (logos of the group's brands); a tapped group lists its brands under the cards */
const MK_GROUPS = ['food', 'shop', 'tech', 'life'];
const MK_GROUP_IC = (() => {
  const s = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  return {food:s('<path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 9h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v2M11 3v2"/>'),
    shop:s('<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    tech:s('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    life:s('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M8 6l2 4M14 6l2 4"/>'),
    ok:s('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), warn:s('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>')};
})();
function mkGroupsHTML(){
  const ids = Object.keys(IPOS), cur = MK_GROUPS.includes(state.mkcat) ? state.mkcat : '';
  const card = k => { const m = ids.filter(id => IPOS[id].cat === k);
    return `<button type="button" class="mkgrp" data-mkcat="${k}" aria-pressed="${cur === k}"><span class="mkg-h"><i>${MK_GROUP_IC[k]}</i>${t('cat.' + k)}</span>
      <span class="mkg-lg">${m.slice(0, 4).map(id => typeof stockLogo === 'function' ? stockLogo(id) : '').join('')}</span><small>${t('mk3.nBrands', {n:m.length})}</small></button>`; };
  return `<div class="sec-title"><h2>${t('mk3.groups')}</h2><em>${t('mk3.groupsSub')}</em></div>
    <div class="mkgroups">${MK_GROUPS.map(card).join('')}</div>
    ${cur ? `<div class="hgrid mkbrands">${ids.filter(id => IPOS[id].cat === cur).map(hmTileHTML).join('')}</div>` : ''}`;
}
/* "checked before you buy": up to 3 brands that passed all 6 checks, and the 3 with the most findings */
function mkChecksHTML(){
  const ids = Object.keys(IPOS);
  const ok = ids.filter(id => foundCount(IPOS[id]) === 0).slice(0, 3);
  const bad = ids.filter(id => foundCount(IPOS[id]) > 0).sort((a, b) => foundCount(IPOS[b]) - foundCount(IPOS[a])).slice(0, 3);
  const row = (id, txt) => `<button type="button" class="mkc-row" data-open="${id}">${typeof stockLogo === 'function' ? stockLogo(id) : ''}<span><b>${esc(IPOS[id].brand.split(' · ')[0])}</b><em>${txt}</em></span></button>`;
  return `<div class="sec-title"><h2>${t('mk3.checks')}</h2><em>${t('mk3.checksSub')}</em></div>
    <div class="mkchecks"><div class="mkc ok"><h3>${MK_GROUP_IC.ok}${t('mk3.ok')}</h3>${ok.map(id => row(id, okLabel(IPOS[id]))).join('')}</div>
    <div class="mkc bad"><h3>${MK_GROUP_IC.warn}${t('mk3.bad')}</h3>${bad.map(id => row(id, t('sgn.know', {n:foundCount(IPOS[id])}))).join('')}</div></div>`;
}
function mkOverviewHTML(){
  const k = MK_KINDS.includes(state.mmv) ? state.mmv : 'gain';
  const closing = Object.keys(FUNDS).filter(id => { const s = fundStatus(FUNDS[id]); return s && s.s === 'open' && s.left <= 3; }).sort((a, b) => FUNDS[a].to.localeCompare(FUNDS[b].to)).slice(0, 3);
  const tile = (go, ic, title, sub) => `<button type="button" class="mkentry" data-mkgo="${go}"><span class="mke-ic" aria-hidden="true">${ic}</span><b>${title}</b><small>${sub}</small></button>`;
  return `
    ${mkGroupsHTML()}
    ${mkChecksHTML()}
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
      ${tile('dr', '⇄', t('mk2.dr'), t('mk2.drSub'))}
      ${tile('etf', '≡', t('mk2.etf'), t('mk2.etfSub'))}
      ${tile('reit', '⌂', t('mk2.reit'), t('mk2.reitSub'))}
      ${tile('th', '▤', t('mk2.thAll'), t('mk2.thAllSub'))}
    </div>
    ${closing.length ? `<div class="sec-title"><h2>${t('mk.closing')}</h2><em>${t('mk.closingSub')}</em></div><div class="slist">${closing.map(fundRow).join('')}</div>` : ''}`;
}
/* other listed products with real closes (k in LIVE.th): DR = foreign stock receipts, ETF, REIT and infrastructure funds.
   Each page says what the product is and what to watch out for, then lists the prices. No buy button: there is no card to check. */
const MK_XA = ['dr', 'etf', 'reit'];
function mkXaSyms(k){ return Object.keys(LIVE.th).filter(s => LIVE.th[s].k === k); }
function mkXaHTML(k){
  const syms = mkXaSyms(k);
  const rows = syms.map(s => { const q = LIVE.th[s]; return qrow({sym:s, mkt:'TH', sub:LIVE.names[s] || s, p:q.p || 0, last:q.l, cur:'THB'}); });
  return `<div class="card about" style="margin:14px 16px 0"><h3 style="margin:0 0 6px">${t('xa.' + k + '.what')}</h3><p>${t('xa.' + k + '.body')}</p>
      <ul class="list"><li>${t('xa.' + k + '.p1')}</li><li>${t('xa.' + k + '.risk')}</li></ul></div>
    <div class="sec-title"><h2>${t('xa.list')}</h2><em>${t('xa.' + k + '.listSub')}</em></div>
    <div class="slist">${rows.join('')}</div>
    <p class="asof" style="margin-top:8px">${syms.length && typeof priceNote === 'function' ? priceNote(syms[0]) : ''}</p>`;
}
/* detail pages (th / gold / bond / stock) get a back bar to the overview instead of the old tabs */
function mkDetailBar(mt){
  return `<div class="topbar mkback"><button class="back" type="button" data-mt="rec" aria-label="${t('mk2.back')}">${BACK_SVG}</button><b class="pftitle">${mt === 'stock' && state.sf === 'US' ? t('mk2.us') : mt === 'th' ? t('mk2.thAll') : t('mk.tab.' + mt)}</b><span></span></div>`;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-mkgo],[data-mmv],[data-mkcat]') : null;
    if (!el || state.screen !== 'market') return;
    if (el.dataset.mkcat){ state.mkcat = state.mkcat === el.dataset.mkcat ? '' : el.dataset.mkcat; const app = document.getElementById('app'), y = app.scrollTop; rerender(true); app.scrollTop = y; const b = app.querySelector(`[data-mkcat="${el.dataset.mkcat}"]`); if (b) b.focus(); return; }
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
