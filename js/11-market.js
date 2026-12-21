/* ================= market ================= */
/* tab labels and source names are looked up at render time, so they follow the TH / EN switch */
const MKT_TABS = ['rec', 'th', 'gold', 'bond', 'stock'];
const mktSrc = mt => ({
  rec:[['https://www.set.or.th/th/market/index/set100/overview', t('mk.srcSetVal')], FINN_TERM],
  th:[['https://www.set.or.th/th/market/index/set/overview', t('mk.srcSet')]],
  gold:[['https://www.goldtraders.or.th/', t('mk.srcGold')]],
  bond:[['https://www.thaibma.or.th/EN/Market/YieldCurve/Government.aspx', 'ThaiBMA: Government Bond Yield Curve']],
  stock:[['https://www.set.or.th/th/market/index/set100/overview', t('mk.srcSetLong')]],
  dr:[['https://www.set.or.th/th/market/product/dr/overview', 'SET: DR'], ['https://finance.yahoo.com/', t('xa.src')]],
  etf:[['https://www.set.or.th/th/market/product/etf/overview', 'SET: ETF'], ['https://finance.yahoo.com/', t('xa.src')]],
  reit:[['https://www.set.or.th/th/listing/equities/reits', 'SET: REIT'], ['https://finance.yahoo.com/', t('xa.src')]]
})[mt] || [];
function idxCard(k, big){
  const i = LIVE.idx[k], up = i.p > 0 ? 'up' : i.p < 0 ? 'down' : 'flat';
  const idxNote = (state.mdata && state.mdata.mode === 'trinity') ? LIVE.asof : i.sim === false ? t('mk.idxReal', {d:thaiShortDate(i.date)}) : t('mk.demoData');
  return big ? `<div class="idxbig"><div class="m">${t('mk.index', {k})} · ${idxNote}</div><div class="v num">${nf(i.l)}</div>
      <div class="vc">${chgHTML(i.p)}<span class="num ${up}">${t('mk.pts', {n:(i.c > 0 ? '+' : '') + nf(i.c)})}</span></div>
      <div class="hl2"><span>${t('mk.high')} <b class="num">${nf(i.h)}</b></span><span>${t('mk.low')} <b class="num">${nf(i.lo)}</b></span>${i.v ? `<span>${t('mk.value')} <b class="num">${nf(i.v / 1000, 1)}</b> ${t('mk.bnBaht')}</span>` : ''}</div></div>`
    : `<div class="idxmini"><span class="m">${k}</span><b class="num">${nf(i.l)}</b>${chgHTML(i.p)}</div>`;
}
function moverRow([s, last, p, v]){
  const own = Object.values(IPOS).find(x => x.ticker === s);
  return qrow({sym:s, mkt:'TH', sub:(v ? t('mk.valM', {v:nf(v, 0)}) : own ? own.brand.split(' · ')[0] : LIVE.names[s] || t('mk.inSet100')), p, last, cur:'THB', open:own ? own.id : null, sim:typeof isStockMock === 'function' ? isStockMock(s) : true});
}

/* popular: ranked by today's traded value on SET (real snapshot), among the stocks Trinity 2.0 covers */
function popularOwly(){ return Object.values(IPOS).filter(s => LIVE.th[s.ticker]).sort((a, b) => LIVE.th[b.ticker].v - LIVE.th[a.ticker].v); }
function popRow(s, i){
  const q = LIVE.th[s.ticker];
  return qrow({sym:s.ticker, mkt:'TH', sub:s.brand.split(' · ')[0], sub2:t('mk.valM', {v:nf(q.v, 0)}), p:q.p, last:q.l, cur:'THB', open:s.id, pre:`<span class="rank r${i + 1}">${i + 1}</span>`, sim:typeof isStockMock === 'function' ? isStockMock(s.ticker) : true});
}
function recTab(){
  const pops = popularOwly().slice(0, 5);
  const closing = Object.keys(FUNDS).filter(id => { const s = fundStatus(FUNDS[id]); return s && s.s === 'open' && s.left <= 3; }).sort((a, b) => FUNDS[a].to.localeCompare(FUNDS[b].to)).slice(0, 4);
  const play = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="3" width="13" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 7.5l4 2.5-4 2.5z" fill="currentColor"/></svg>';
  return `<div class="sec-title" style="margin-top:6px"><h2>${t('mk.popular')}</h2><em>${t('mk.popularSub')}</em></div>
    <div class="slist">${pops.map(popRow).join('')}</div>
    <p class="asof" style="margin-top:8px">${typeof isMockData === 'function' && !isMockData() ? t('mk.rankNote', {d:LIVE.asof}) : t('mk.mockNote')}</p>
    <div class="sec-title"><h2>${t('mk.busiest')}</h2><em>${t('mk.busiestSub')}</em></div><div class="slist">${LIVE.val.map(moverRow).join('')}</div>
    ${closing.length ? `<div class="sec-title"><h2>${t('mk.closing')}</h2><em>${t('mk.closingSub')}</em></div><div class="slist">${closing.map(fundRow).join('')}</div>
    <button class="textbtn" type="button" data-gofunds="all" style="margin:8px 20px 0">${t('mk.allFunds')}</button>` : ''}
    <div class="sec-title"><h2>${t('mk.learn')}</h2><em>${t('mk.learnSub')}</em></div>
    <div class="mgroup" style="margin:0 16px">
      <button type="button" class="mrow" data-reelof="news-intro"><span class="mic">${play}</span><span class="mtx"><b>${t('mk.pttClip')}</b><small>${t('mk.pttClipSub')}</small></span>${CHEV}</button>
      <button type="button" class="mrow" data-askai><span class="mic">${IC.chat}</span><span class="mtx"><b>${t('mk.askAi')}</b><small>${t('mk.askAiSub')}</small></span>${CHEV}</button>
      <button type="button" class="mrow" data-goto="home"><span class="mic">${IC.info}</span><span class="mtx"><b>${t('mk.readCards')}</b><small>${t('mk.readCardsSub')}</small></span>${CHEV}</button>
    </div>`;
}
function marketScreen(){
  const mt = state.mt || 'rec';
  let body = '';
  const mk2 = typeof mkOverviewHTML === 'function';   /* mixed layout: js/40-market.js */
  if (mt === 'rec') body = mk2 ? mkOverviewHTML() : recTab();
  else if (typeof MK_XA !== 'undefined' && MK_XA.includes(mt)) body = mkXaHTML(mt);
  else if (mt === 'th'){
    body = `${idxCard('SET', true)}
      <div class="idxgrid">${['SET50','SET100','SETHD','SETESG','mai'].map(k => idxCard(k)).join('')}</div>
      <div class="sec-title"><h2>${t('mk.gainers')}</h2><em>${t('mk.inSet100Sub')}</em></div><div class="slist">${LIVE.gain.map(moverRow).join('')}</div>
      <div class="sec-title"><h2>${t('mk.losers')}</h2><em>${t('mk.inSet100Sub')}</em></div><div class="slist">${LIVE.lose.map(moverRow).join('')}</div>
      <div class="sec-title"><h2>${t('mk.topValue')}</h2><em>${t('mk.mBaht')}</em></div><div class="slist">${LIVE.val.map(moverRow).join('')}</div>`;
  } else if (mt === 'gold'){
    const g = LIVE.gold, spread = g.barSell - g.barBuy;
    body = `<div class="goldcard"><div class="m">${t('mk.goldBar')}${g.sim ? ' · ' + t('mk.demoData') : ''}</div>
        <div class="gprice"><div><span>${t('mk.goldBuy')}</span><b class="num">${nf(g.barBuy)}</b></div><div><span>${t('mk.goldSell')}</span><b class="num">${nf(g.barSell)}</b></div></div>
        <div class="vc">${chgHTML(g.barChgDay / g.barSell * 100)}<span class="num ${g.barChgDay > 0 ? 'up' : g.barChgDay < 0 ? 'down' : 'flat'}">${t('mk.goldChg', {n:g.barChgDay})}</span></div>
        <div class="m" style="margin-top:8px">${t('mk.goldNo', {n:g.no})} · ${g.sim ? g.t : t('pt.gta', {t:g.t})}</div></div>
      <div class="goldbuy"><button class="btn" type="button" data-buygold>${t('mk.goldSave')}</button><button class="ghostbtn" type="button" data-goport="gold">${t('mk.goldPort')}</button></div>
      <div class="slist kvlist">
        <div class="srow static"><span class="sr-id"><b>${t('mk.orn')}</b><span class="sub"><em>${t('mk.ornSell')}</em></span></span><span></span><span class="sr-px"><b class="num">${nf(g.ornSell)}</b> <small>THB</small></span><span></span></div>
        <div class="srow static"><span class="sr-id"><b>${t('mk.ornTax')}</b><span class="sub"><em>${t('mk.ornTaxSub')}</em></span></span><span></span><span class="sr-px"><b class="num">${nf(g.ornTax)}</b> <small>THB</small></span><span></span></div>
      </div>
      <div class="card about" style="margin:14px 16px 0"><span class="chip c-info brandtag">${t('mk.goldHow')}</span>
        <p>${t('mk.goldSpread', {n:nf(spread, 0), p:nf(spread / g.barSell * 100)})}</p></div>`;
  } else if (mt === 'bond'){
    const pts = LIVE.curve, W = 340, H = 150, px = i => 14 + i * (W - 28) / (pts.length - 1), mn = 0.6, mx = 3.4, py = v => 12 + (H - 34) * (1 - (v - mn) / (mx - mn));
    const path = pts.map(([, v], i) => (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(v).toFixed(1)).join(' ');
    body = `<div class="card ycard"><div class="m">${t('mk.yield')} · ${LIVE.bondAsof}</div>
        <svg viewBox="0 0 ${W} ${H + 6}" width="100%" role="img" aria-label="${t('mk.yieldAria', {a:nf(pts[0][1]), b:nf(pts[pts.length - 1][1])})}">
          ${[1, 2, 3].map(v => `<line x1="10" x2="${W - 8}" y1="${py(v)}" y2="${py(v)}" stroke="var(--line)"/><text x="12" y="${py(v) - 3}" font-size="11" text-anchor="start" style="fill:var(--muted)">${v}%</text>`).join('')}
          <path d="${path} L${px(pts.length - 1)} ${H - 22} L${px(0)} ${H - 22}Z" fill="var(--lens-soft)" opacity=".7"/><path d="${path}" fill="none" stroke="var(--lens)" stroke-width="2.4" stroke-linejoin="round"/>
          ${pts.map(([l, v], i) => `<circle cx="${px(i)}" cy="${py(v)}" r="3.2" fill="var(--lens)"/><text x="${px(i)}" y="${H - 6}" font-size="11" text-anchor="middle" style="fill:var(--muted)">${l}</text>`).join('')}
        </svg>
        <p class="small muted" style="margin:6px 0 0">${t('mk.yieldLonger')} ${t('mk.yr1')} <b class="num">${nf(pts[1][1])}%</b> · ${t('mk.yr5')} <b class="num">${nf(pts[4][1])}%</b> · ${t('mk.yr10')} <b class="num">${nf(pts[5][1])}%</b></p></div>
      <div class="sec-title"><h2>${t('mk.benchmarks')}</h2><em>${t('mk.benchmarksSub')}</em></div>
      <div class="slist">${LIVE.bonds.map(([c, n, ttm, y, bp]) => `<button type="button" class="srow" data-bond="${c}" aria-label="${t('mk.bondAria', {n, y:nf(y)})}"><span class="sr-id"><b>${c}</b><span class="sub"><em>${n} · ${t('mk.yrsLeft', {n:ttm})}</em></span></span><span class="chg ${bp > 0 ? 'up' : bp < 0 ? 'down' : 'flat'}">${TRI[bp > 0 ? 'up' : bp < 0 ? 'down' : 'flat']}<span class="num">${nf(Math.abs(bp))} bps</span></span><span class="sr-px"><b class="num">${nf(y)}</b> <small>%</small></span>${CHEV}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 20px 0">${t('mk.bpsNote')}</p>
      <button class="promo" type="button" data-gofunds="term" style="margin-top:14px"><span class="fundico">${FUND_ICON}</span><span><b>${t('mk.bondEasy')}</b><span>${t('mk.bondEasySub')}</span></span>${CHEV}</button>`;
  } else {
    const f = state.sf || 'all';
    const us = Object.entries(LIVE.us).map(([s, u]) => ({sym:s, mkt:'US', sub:u.n, p:u.pc, last:u.p, cur:'USD'}));
    const thOrder = ['SCB', 'TISCO', 'CPALL', 'GULF', 'PTT', 'BDMS', 'ADVANC', 'KBANK', 'CRC', 'MINT'];
    const th = thOrder.map(tk => { const own = Object.values(IPOS).find(x => x.ticker === tk), q = LIVE.th[tk]; return {sym:tk, mkt:'TH', sub:own ? own.brand.split(' · ')[0] : LIVE.names[tk], p:q.p, last:q.l, cur:'THB', open:own ? own.id : null}; });
    const mixed = [th[0], th[1], us[0], th[2], th[3], th[4], th[5], th[6]].concat(us.slice(1), th.slice(7));
    const rows = (f === 'TH' ? th : f === 'US' ? us : f === 'own' ? th.filter(r => r.open) : mixed);
    body = `<div class="cats" role="group" aria-label="${t('mk.sfAria')}">${['all', 'TH', 'US', 'own'].map(k => `<button type="button" data-sf="${k}" aria-pressed="${f === k}">${t('mk.sf.' + k)}</button>`).join('')}</div>
      <div class="slist">${rows.map(qrow).join('')}</div>
      <div class="idxgrid" style="margin-top:14px">${Object.entries(LIVE.usIdx).map(([k, u]) => `<div class="idxmini"><span class="m">${k}</span><b class="num">${nf(u.p)}</b>${chgHTML(u.pc)}</div>`).join('')}</div>
      <p class="small muted" style="margin:10px 20px 0">${typeof srcLine === 'function' ? srcLine() : t('mk.demoData')} · ${t('mk.stockNote')}</p>`;
  }
  return `<div class="pgband pg-market">
    <div class="topband">${appbar()}
      <section class="hero mhero" aria-label="${t('mk.today')}"><h1>${t('mk.today')}</h1><p>${t('mk.heroSub')}</p></section>
    </div>${mk2 && mt === 'rec' && typeof mkTopHTML === 'function' ? mkTopHTML() : ''}</div>
    ${mk2 ? (mt === 'rec' ? '' : mkDetailBar(mt)) : `<div class="seg fseg scroll"><div class="track" role="tablist" aria-label="${t('mk.tabsAria')}">${MKT_TABS.map(k => `<button role="tab" type="button" data-mt="${k}" aria-selected="${mt === k}">${t('mk.tab.' + k)}</button>`).join('')}</div></div>`}
    <div class="mbody">${body}</div>
    <div class="card" style="margin:16px 16px 0"><p class="small" style="margin:0 0 6px"><b>${t('mk.sources')}</b></p><ul class="fsrc">${mktSrc(mt).map(([u, n]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul></div>
    <p class="disclaimer">${state.mdata && state.mdata.mode === 'local' ? t('mk.discLocal', {d:LIVE.asof}) : state.mdata && state.mdata.mode === 'real' ? t('mk.discReal', {d:LIVE.asof, g:typeof goldNote === 'function' ? goldNote() : ''}) : t('mk.discMock')} ${t('mk.discEnd')}</p>`;
}

