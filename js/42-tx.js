/* Demo selling (stocks and gold only: funds have no daily NAV in the demo) and the new
   "รายการ" (transactions) screen that replaces txScreen: month summary (bought / sold / realised gain),
   two filter rows (what happened, which asset + month), rows with units x price, realised gain and the
   buy reason; sells keep the answer to "is the reason you bought still true?".
   Realised gain uses the average cost of what you hold. Data helpers first (tests/tx2.test.js). */
const TX_KINDS = ['all', 'buy', 'sell', 'money'];
const TX_ASSETS = ['all', 'stock', 'fund', 'gold'];
const r2 = n => Math.round(n * 100) / 100;

/* unit price of a buy or sell: stored since this version, worked out from amount / units for older rows */
const txUnitPx = x => x.px > 0 ? x.px : x.q > 0 && x.a > 0 ? x.a / x.q : null;
const txKindOf = x => x.k === 'out' ? 'buy' : x.k === 'sell' ? 'sell' : 'money';
function txMonths(tx){ return [...new Set(tx.map(x => String(x.d).slice(0, 7)))].filter(m => /^\d{4}-\d\d$/.test(m)).sort().reverse(); }
function txFilter(tx, f){
  return tx.filter(x => (f.kind === 'all' || !f.kind || txKindOf(x) === f.kind)
    && (f.asset === 'all' || !f.asset || x.t === f.asset)
    && (f.month === 'all' || !f.month || String(x.d).slice(0, 7) === f.month));
}
function txSum(tx, month){
  const rows = month && month !== 'all' ? tx.filter(x => String(x.d).slice(0, 7) === month) : tx;
  return rows.reduce((s, x) => {
    if (x.k === 'out') s.buy = r2(s.buy + (+x.a || 0));
    if (x.k === 'sell'){ s.sell = r2(s.sell + (+x.a || 0)); s.gain = r2(s.gain + (+x.gain || 0)); }
    return s;
  }, {buy:0, sell:0, gain:0});
}
/* what you can sell: units held, average cost per unit, today's sell price (gold: the shop's buy-back price) */
function sellQuote(kind, id, p, prices){
  if (kind === 'stock'){
    const h = p.stocks[id]; if (!h || !(h.q > 0)) return null;
    return {q:h.q, avg:h.cost / h.q, px:prices.stock(id)};
  }
  if (kind === 'gold'){
    if (!(p.gold.w > 0)) return null;
    return {q:p.gold.w, avg:p.gold.cost / p.gold.w, px:prices.gold()};
  }
  if (kind === 'fund'){
    /* only units bought at a real NAV can be sold (money put in before NAV was used has no units) */
    const h = p.funds[id], n = prices.fund ? prices.fund(id) : null;
    if (!h || !(h.u > 0) || !n || !(n.nav > 0)) return null;
    return {q:h.u, avg:(h.ua || 0) / h.u, px:n.nav, navDate:n.date};
  }
  return null;
}
/* sell q units: cash in, units and cost out at average cost, one 'sell' row in the history.
   Returns the new history row, or an error key: 'none' (nothing held) / 'qty' (zero, too many, or bad). */
function sellApply({kind, id, q, still}, w, p, prices, d){
  const s = sellQuote(kind, id, p, prices);
  if (!s) return 'none';
  q = kind === 'stock' ? Math.floor(+q) : Math.round(+q * 1e4) / 1e4;
  if (!(q > 0) || q > s.q + 1e-9) return 'qty';
  const a = r2(q * s.px), cost = q * s.avg, gain = r2(a - cost);
  w.bal = r2(w.bal + a);
  if (kind === 'stock'){
    const h = p.stocks[id]; h.q = r2(h.q - q) ; h.cost = r2(h.cost - cost);
    if (h.q <= 1e-9) delete p.stocks[id];
  } else if (kind === 'fund'){
    const h = p.funds[id]; h.u = Math.round((h.u - q) * 1e4) / 1e4; h.ua = r2((h.ua || 0) - cost); h.amt = r2(h.amt - cost);
    if (h.u <= 1e-9){ delete h.u; delete h.ua; if (h.amt <= 0.005) delete p.funds[id]; }
  } else {
    p.gold.w = Math.round((p.gold.w - q) * 1e4) / 1e4; p.gold.cost = r2(p.gold.cost - cost);
    if (p.gold.w <= 1e-9){ p.gold.w = 0; p.gold.cost = 0; }
  }
  const row = {d, k:'sell', a, t:kind, id, q, px:s.px, gain, still:still === 'yes' || still === 'no' ? still : null, ...(s.navDate ? {navDate:s.navDate} : {})};
  w.tx.unshift(row);
  return row;
}
const SELL_PRICES = {stock:id => pxOf(id), gold:() => LIVE.gold.barBuy, fund:id => typeof fundNav === 'function' ? fundNav(id) : null};
const sellKind = () => state.sellK === 'gold' || state.sellK === 'fund' ? state.sellK : 'stock';
/* shares already set aside for a waiting sell order (js/44-orders.js) */
const sellHeld = (kind, id) => kind === 'stock' && typeof ordHeldQty === 'function' ? ordHeldQty(id) : 0;
/* the most recent written reason for this holding, if any */
const txWhy = (kind, id) => (journal().find(j => j.t === kind && j.id === id && j.why) || {}).why || '';
const txName = x => x.t === 'stock' && IPOS[x.id] ? IPOS[x.id].brand.split(' · ')[0] + ' (' + IPOS[x.id].ticker + ')' : x.t === 'gold' ? t('pt.goldName') : x.t === 'fund' && FUNDS[x.id] ? FUNDS[x.id].code : '';

/* ---------- sell screen ---------- */
function sellScreen(){
  const kind = sellKind(), id = kind === 'gold' ? 'gold' : state.sellId;
  const name = kind === 'gold' ? t('pt.goldName') : kind === 'fund' ? (FUNDS[id] ? FUNDS[id].code : id) : IPOS[id] ? IPOS[id].brand.split(' · ')[0] : id;
  const top = pageTop(t('tx2.sellX', {x:name}), t('pt.sim'));
  if (state.sdone && state.sdone.order) return top + `<div class="buywrap">${ordPlacedHTML(state.sdone.order)}</div>`;
  if (state.sdone){
    const x = state.sdone;
    return top + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>${t('tx2.sold')}</h3>
      <p class="num">${t('tx2.soldLine', {q:fmtQ(x.q), u:unitOf(kind), px:nf(x.px, kind === 'fund' ? 4 : 2), a:nf(x.a)})}</p>
      <p class="tx2gain ${x.gain > 0 ? 'up' : x.gain < 0 ? 'down' : ''}">${t('tx2.gainIs', {g:(x.gain > 0 ? '+' : '') + nf(x.gain)})}</p>
      <div class="openbtns"><button class="btn" type="button" data-gotx>${t('tx2.seeList')}</button><button class="ghostbtn" type="button" data-goport="${kind}">${t('tx2.backPort')}</button></div></div></div>`;
  }
  const s = sellQuote(kind, id, port(), SELL_PRICES);
  if (!s) return top + emptyCard(t('tx2.nothing'), t('tx2.nothingSub'));
  const held = sellHeld(kind, id), free = kind === 'stock' ? s.q - held : s.q;
  const q = state.sellQ ?? free;
  const why = txWhy(kind, id), still = state.sellStill || null;
  const half = kind === 'stock' ? Math.max(1, Math.floor(free / 2)) : Math.round(free / 2 * 1e4) / 1e4;
  const tk = kind === 'stock' && IPOS[id] ? IPOS[id].ticker : '';
  const pxLabel = kind === 'gold' ? t('tx2.pxGold') : kind === 'fund' ? t('tx2.pxFund', {d:fmtD(s.navDate)}) : t('tx2.pxStock');
  return top + `<div class="buywrap">
    <div class="card selltop"><div class="askv"><span>${t('tx2.have')}</span><b class="num">${fmtQ(s.q)} ${unitOf(kind)}</b></div>
      ${held ? `<div class="askv"><span>${t('od.heldSell')}</span><b class="num">${fmtQ(held)} ${unitOf(kind)}</b></div>` : ''}
      <div class="askv"><span>${t('tx2.avg')}</span><b class="num">${nf(s.avg, kind === 'fund' ? 4 : 2)}</b></div>
      <div class="askv"><span>${pxLabel}</span><b class="num">${nf(s.px, kind === 'fund' ? 4 : 2)}</b></div></div>
    ${tk && typeof ordTypeCard === 'function' ? ordTypeCard('sell', tk, s.px) : ''}
    <div class="card"><label for="sellq"><b>${t('tx2.howMany', {u:unitOf(kind)})}</b></label>
      <div class="amtinput"><input id="sellq" type="number" inputmode="${kind === 'stock' ? 'numeric' : 'decimal'}" min="${kind === 'stock' ? 1 : 0.0001}" max="${free}" step="${kind === 'stock' ? 1 : 0.0001}" value="${q}"></div>
      <div class="quick"><button type="button" data-sellq="${half}">${t('tx2.half')}</button><button type="button" data-sellq="${free}">${t('tx2.all')}</button></div>
      <div id="sellout" aria-live="polite">${sellOutHTML(kind, sellEff(kind, s), q)}</div></div>
    ${why ? `<div class="card sellwhy"><b>${t('tx2.whyQ')}</b><p>“${esc(why)}”</p>
      <div class="quick" role="group" aria-label="${t('tx2.whyQ')}"><button type="button" data-sellstill="yes" aria-pressed="${still === 'yes'}">${t('tx2.stillYes')}</button><button type="button" data-sellstill="no" aria-pressed="${still === 'no'}">${t('tx2.stillNo')}</button></div>
      <p class="small muted" style="margin:6px 0 0">${t(still === 'yes' ? 'tx2.stillYesTip' : still === 'no' ? 'tx2.stillNoTip' : 'tx2.whyTip')}</p></div>` : `<div class="card sellwhy"><p class="small muted" style="margin:0">${t('tx2.noWhy')}</p></div>`}
    <button class="btn" type="button" id="sellgo" data-sellgo>${sellBtnText(kind, s)}</button>
    <p class="disclaimer" style="padding:0">${t(kind === 'fund' ? 'tx2.sellNoteFund' : 'tx2.sellNote')}</p></div>`;
}
/* the sell screen's numbers: free units (not set aside for a waiting order) and, for a waiting order, its price */
const sellWaiting = (kind, s) => kind === 'stock' && typeof ordWaiting === 'function' && ordCanLimit(IPOS[state.sellId] ? IPOS[state.sellId].ticker : '') && ordWaiting('sell', s.px);
function sellEff(kind, s){
  const free = kind === 'stock' ? s.q - sellHeld(kind, state.sellId) : s.q;
  return {...s, q:free, px:sellWaiting(kind, s) ? state.lim : s.px};
}
const sellBtnText = (kind, s) => sellWaiting(kind, s) ? t('od.sellBtn', {p:nf(state.lim)}) : t('tx2.sellBtn');
function sellOutHTML(kind, s, q){
  const n = kind === 'stock' ? Math.floor(+q) : +q, ok = n > 0 && n <= s.q + 1e-9;
  if (!ok) return `<p class="hint bad">${t('tx2.qtyBad', {n:fmtQ(s.q), u:unitOf(kind)})}</p>`;
  const a = n * s.px, g = a - n * s.avg;
  return `<div class="askv"><span>${t('tx2.get')}</span><b class="num">≈ ${nf(a)} ${t('pt.baht')}</b></div>
    <div class="askv"><span>${t('tx2.gain')}</span><b class="num ${g > 0.004 ? 'up' : g < -0.004 ? 'down' : ''}">${g > 0.004 ? '+' : ''}${nf(g)} ${t('pt.baht')}</b></div>`;
}

/* ---------- transactions screen (layout from the picked "mixed" mockup) ---------- */
/* realised gain as % of what the sold units cost */
const txGainPct = x => { const cost = (+x.a || 0) - (+x.gain || 0); return cost > 0 ? Math.round((+x.gain || 0) / cost * 1000) / 10 : 0; };
/* answer "is the buy reason still true?" later, from the list; i is the row's place in the full history */
function txSetStill(tx, i, v){ const x = tx[i]; if (!x || x.k !== 'sell' || (v !== 'yes' && v !== 'no')) return false; x.still = v; return true; }
const txWhyFor = x => (journal().find(j => j.t === x.t && j.id === x.id && j.why && (x.k === 'sell' || j.d === x.d)) || {}).why || '';
function txRowHTML(x, i){
  const k = txKindOf(x), px = txUnitPx(x);
  const open = x.t === 'stock' && IPOS[x.id] ? `data-open="${x.id}"` : x.t === 'fund' && FUNDS[x.id] ? `data-fund="${x.id}"` : '';
  const pos = (+x.gain || 0) > 0, neg = (+x.gain || 0) < 0;
  let head, sub, right2 = '', box = '';
  if (k === 'money'){
    head = `<b>${x.k === 'in' ? '+ ' : '− '}${t(x.k === 'in' ? 'tx2.moneyIn' : 'tx2.moneyOut')}</b>`;
    sub = t(x.k === 'in' ? 'tx2.f.in' : 'tx2.f.out');
  } else {
    const code = x.t === 'stock' && IPOS[x.id] ? IPOS[x.id].ticker : x.t === 'fund' && FUNDS[x.id] ? FUNDS[x.id].code : x.t === 'gold' ? t('tx2.goldBar') : esc(x.m || '');
    const brand = x.t === 'stock' && IPOS[x.id] ? IPOS[x.id].brand.split(' · ')[0] : x.t === 'fund' ? t('pt.k.fund') : x.t === 'gold' ? t('pt.k.gold') : '';
    head = `<span class="tx3k k-${k}">${t('tx2.k.' + k)}</span> <b>${esc(code)}</b> <span class="muted">${esc(brand)}</span>`;
    sub = x.t === 'fund' && !(x.q > 0 && x.px) ? t('tx2.navWait') : x.t === 'fund' ? t('fn.txLine', {u:nf(x.q, 4), nav:nf(x.px, 4)}) : x.q > 0 && px ? t('tx2.lineBuy', {q:fmtQ(x.q), u:unitOf(x.t, x.unitLabel), px:nf(px)}) : '';
    if (x.lim) sub += ' · ' + t('od.tag', {p:nf(x.lim)});
    const why = txWhyFor(x);
    if (k === 'sell'){
      right2 = `<small class="${pos ? 'up' : neg ? 'down' : 'muted'}">${t('tx2.gainPct', {g:(pos ? '+' : '') + nf(x.gain || 0), p:(pos ? '+' : '') + txGainPct(x).toFixed(1)})}</small>`;
      if (x.still) box = `<div class="tx3box">${t('tx2.stillWas.' + x.still)}</div>`;
      else if (why) box = state.txAsk === i
        ? `<div class="tx3box"><span>${t('tx2.askQ')} <em>“${esc(why)}”</em></span><span class="tx3ans"><button type="button" data-txstill="${i}:yes">${t('tx2.stillYes')}</button><button type="button" data-txstill="${i}:no">${t('tx2.stillNo')}</button></span></div>`
        : `<button type="button" class="tx3box ask" data-txask="${i}"><span>${t('tx2.askQ')}</span><b>${t('tx2.answer')} ›</b></button>`;
    } else if (why) right2 = `<small class="muted tx3why">${t('tx2.boughtFor', {w:esc(why)})}</small>`;
  }
  const plus = k === 'sell' || x.k === 'in';
  const lg = typeof stockLogo !== 'function' ? '' : x.t === 'stock' && IPOS[x.id] ? stockLogo(x.id, 'tx3lg') : x.t === 'fund' && FUNDS[x.id] ? fundLogo(x.id, 'tx3lg')
    : `<span class="lg lg-letter tx3lg k-${k === 'money' ? 'cash' : x.t || 'cash'}" aria-hidden="true">${k === 'money' ? '฿' : x.t === 'gold' ? 'Au' : '•'}</span>`;
  const main = `${lg}<span class="tx3l"><span class="tx3h">${head}</span><small class="muted">${sub}</small></span>
    <span class="tx3r"><b class="num ${plus && k === 'money' ? 'up' : ''}">${plus ? '+' : '−'}${nf(x.a)}</b>${right2}</span>`;
  return `<div class="tx3row">${open ? `<button type="button" class="tx3main" ${open}>${main}</button>` : `<div class="tx3main">${main}</div>`}${box}</div>`;
}
function txScreen2(){
  const w = walletState(), months = txMonths(w.tx);
  const kind = TX_KINDS.includes(state.txk2) ? state.txk2 : state.txf === 'buy' ? 'buy' : 'all';
  const asset = TX_ASSETS.includes(state.txa) ? state.txa : 'all';
  const month = state.txm === 'all' || months.includes(state.txm) ? state.txm : months[0] || 'all';
  const sum = txSum(w.tx, month);
  const mLabel = m => m === 'all' ? t('tx2.allMonths') : fmtD(m + '-01').replace(/^1\s/, '');
  let last = '', list = '', n = 0;
  w.tx.forEach((x, i) => {
    if (!txFilter([x], {kind, asset, month}).length) return;
    if (x.d !== last){ list += `${n ? '</div>' : ''}<h3 class="txday">${fmtD(x.d)}</h3><div class="tx3list">`; last = x.d; }
    list += txRowHTML(x, i); n++;
  });
  if (n) list += '</div>';
  const chip = (attr, k, cur, lab) => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}">${lab}</button>`;
  const gc = sum.gain > 0 ? 'up' : sum.gain < 0 ? 'down' : '';
  /* opened from the bottom tab: a main page, so no back arrow (a same-size spacer keeps the title centred) */
  const back = state.back ? `<button class="back" type="button" data-goback aria-label="${t('pt.back')}">${BACK_SVG}</button>` : '<span class="tx3sp" aria-hidden="true"></span>';
  return `<div class="pgband pg-tx"><div class="topbar">${back}<b class="pftitle">${t('tx2.title')}</b>
      <button type="button" class="tx3auto" data-as-list>${t('tx2.autoPill')} ›</button></div>
    <div class="tx2sum" aria-label="${t('tx2.sumAria', {m:mLabel(month)})}">
      <div><span>${t('tx2.bought')}</span><b class="num">${nf(sum.buy)}</b></div>
      <div><span>${t('tx2.soldSum')}</span><b class="num">${nf(sum.sell)}</b></div>
      <div><span>${t('tx2.gainSum')}</span><b class="num ${gc}">${sum.gain > 0 ? '+' : ''}${nf(sum.gain)}</b></div></div></div>
    <div class="tx3f" role="group" aria-label="${t('pt.txFilter')}">${TX_KINDS.map(k => chip('data-txk2', k, kind, t('tx2.f.' + k))).join('')}</div>
    <div class="tx3f" role="group" aria-label="${t('tx2.assetAria')}">${TX_ASSETS.slice(1).map(k => chip('data-txa', k, asset, t('tx2.a.' + k))).join('')}
      <label class="tx3m"><span class="sr-only">${t('tx2.monthAria')}</span><select id="txm">${['all', ...months].map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${mLabel(m)}</option>`).join('')}</select></label></div>
    ${typeof ordListHTML === 'function' ? ordListHTML() : ''}
    ${n ? list : emptyCard(t('pt.noTx'), t(kind === 'sell' ? 'tx2.noSell' : 'pt.noTxCat'))}
    <p class="disclaimer">${t('tx2.note')}</p>`;
}

if (typeof PORT_SCREENS !== 'undefined'){ PORT_SCREENS.tx = txScreen2; PORT_SCREENS.sell = sellScreen; }

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  const keep = fn => { const app = document.getElementById('app'), y = app.scrollTop; fn(); rerender(true); app.scrollTop = y; };
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-sell],[data-sellq],[data-sellstill],[data-sellgo],[data-txk2],[data-txa],[data-txask],[data-txstill]') : null;
    if (!el) return;
    if (el.dataset.sell){ const [k, id] = el.dataset.sell.split(':'); e.stopPropagation(); return go({screen:'sell', sellK:k, sellId:id, sellQ:null, sellStill:null, sdone:null, otype:'mkt', lim:null, back:{screen:state.screen, pt:state.pt}}); }
    if (state.screen === 'tx'){
      if (el.dataset.txk2) return keep(() => { state.txk2 = el.dataset.txk2; });
      if (el.dataset.txa) return keep(() => { state.txa = state.txa === el.dataset.txa ? 'all' : el.dataset.txa; });
      if (el.dataset.txask) return keep(() => { state.txAsk = +el.dataset.txask; });
      if (el.dataset.txstill){ const [i, v] = el.dataset.txstill.split(':'), w = walletState();
        if (txSetStill(w.tx, +i, v)){ saveWallet(); toast(t('tx2.saved')); } return keep(() => { state.txAsk = null; }); }
    }
    if (state.screen !== 'sell') return;
    const inp = document.getElementById('sellq');
    if (el.dataset.sellq){ inp.value = el.dataset.sellq; state.sellQ = +el.dataset.sellq; inp.dispatchEvent(new Event('input', {bubbles:true})); return; }
    if (el.dataset.sellstill) return keep(() => { state.sellStill = el.dataset.sellstill; state.sellQ = +inp.value; });
    if (el.hasAttribute('data-sellgo')){
      const kind = sellKind(), id = kind === 'gold' ? 'gold' : state.sellId;
      const w = walletState(), p = port(), s = sellQuote(kind, id, p, SELL_PRICES);
      if (s && sellWaiting(kind, s)){
        const o = ordPlace({side:'sell', id, tk:IPOS[id].ticker, q:inp.value, lim:state.lim}, w, p, orders(), LIVE.histAsof, todayISO());
        if (typeof o === 'string'){ toast(t('od.e.' + o)); return; }
        saveOrders(); state.sdone = {order:o}; rerender(); document.getElementById('app').scrollTop = 0; return;
      }
      if (s && kind === 'stock' && Math.floor(+inp.value) > s.q - sellHeld(kind, id)){ toast(t('od.e.shares')); return; }
      const res = sellApply({kind, id, q:inp.value, still:state.sellStill}, w, p, SELL_PRICES, todayISO());
      if (typeof res === 'string'){ toast(t('tx2.err.' + res)); return; }
      w.tx = w.tx.slice(0, 80); saveWallet(); savePort();
      state.sdone = res; rerender(); document.getElementById('app').scrollTop = 0;
    }
  });
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'txm' && state.screen === 'tx') keep(() => { state.txm = e.target.value; });
  });
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'sellq' || state.screen !== 'sell') return;
    const kind = sellKind(), s0 = sellQuote(kind, kind === 'gold' ? 'gold' : state.sellId, port(), SELL_PRICES);
    if (!s0) return;
    const s = sellEff(kind, s0);
    state.sellQ = +e.target.value;
    document.getElementById('sellout').innerHTML = sellOutHTML(kind, s, e.target.value);
    const n = kind === 'stock' ? Math.floor(+e.target.value) : +e.target.value, go = document.getElementById('sellgo');
    go.disabled = !(n > 0 && n <= s.q + 1e-9); go.textContent = sellBtnText(kind, s0);
  });
}
