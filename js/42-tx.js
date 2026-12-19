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
  return null;   /* funds: not in the demo */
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
  } else {
    p.gold.w = Math.round((p.gold.w - q) * 1e4) / 1e4; p.gold.cost = r2(p.gold.cost - cost);
    if (p.gold.w <= 1e-9){ p.gold.w = 0; p.gold.cost = 0; }
  }
  const row = {d, k:'sell', a, t:kind, id, q, px:s.px, gain, still:still === 'yes' || still === 'no' ? still : null};
  w.tx.unshift(row);
  return row;
}
const SELL_PRICES = {stock:id => pxOf(id), gold:() => LIVE.gold.barBuy};
/* the most recent written reason for this holding, if any */
const txWhy = (kind, id) => (journal().find(j => j.t === kind && j.id === id && j.why) || {}).why || '';
const txName = x => x.t === 'stock' && IPOS[x.id] ? IPOS[x.id].brand.split(' · ')[0] + ' (' + IPOS[x.id].ticker + ')' : x.t === 'gold' ? t('pt.goldName') : x.t === 'fund' && FUNDS[x.id] ? FUNDS[x.id].code : '';

/* ---------- sell screen ---------- */
function sellScreen(){
  const kind = state.sellK === 'gold' ? 'gold' : 'stock', id = kind === 'gold' ? 'gold' : state.sellId;
  const name = kind === 'gold' ? t('pt.goldName') : IPOS[id] ? IPOS[id].brand.split(' · ')[0] : id;
  const top = pageTop(t('tx2.sellX', {x:name}), t('pt.sim'));
  if (state.sdone){
    const x = state.sdone;
    return top + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>${t('tx2.sold')}</h3>
      <p class="num">${t('tx2.soldLine', {q:fmtQ(x.q), u:unitOf(kind), px:nf(x.px), a:nf(x.a)})}</p>
      <p class="tx2gain ${x.gain > 0 ? 'up' : x.gain < 0 ? 'down' : ''}">${t('tx2.gainIs', {g:(x.gain > 0 ? '+' : '') + nf(x.gain)})}</p>
      <div class="openbtns"><button class="btn" type="button" data-gotx>${t('tx2.seeList')}</button><button class="ghostbtn" type="button" data-goport="${kind}">${t('tx2.backPort')}</button></div></div></div>`;
  }
  const s = sellQuote(kind, id, port(), SELL_PRICES);
  if (!s) return top + emptyCard(t('tx2.nothing'), t('tx2.nothingSub'));
  const q = state.sellQ ?? (kind === 'stock' ? s.q : s.q);
  const why = txWhy(kind, id), still = state.sellStill || null;
  const half = kind === 'stock' ? Math.max(1, Math.floor(s.q / 2)) : Math.round(s.q / 2 * 1e4) / 1e4;
  return top + `<div class="buywrap">
    <div class="card selltop"><div class="askv"><span>${t('tx2.have')}</span><b class="num">${fmtQ(s.q)} ${unitOf(kind)}</b></div>
      <div class="askv"><span>${t('tx2.avg')}</span><b class="num">${nf(s.avg)}</b></div>
      <div class="askv"><span>${t(kind === 'gold' ? 'tx2.pxGold' : 'tx2.pxStock')}</span><b class="num">${nf(s.px)}</b></div></div>
    <div class="card"><label for="sellq"><b>${t('tx2.howMany', {u:unitOf(kind)})}</b></label>
      <div class="amtinput"><input id="sellq" type="number" inputmode="${kind === 'stock' ? 'numeric' : 'decimal'}" min="${kind === 'stock' ? 1 : 0.0001}" max="${s.q}" step="${kind === 'stock' ? 1 : 0.0001}" value="${q}"></div>
      <div class="quick"><button type="button" data-sellq="${half}">${t('tx2.half')}</button><button type="button" data-sellq="${s.q}">${t('tx2.all')}</button></div>
      <div id="sellout" aria-live="polite">${sellOutHTML(kind, s, q)}</div></div>
    ${why ? `<div class="card sellwhy"><b>${t('tx2.whyQ')}</b><p>“${esc(why)}”</p>
      <div class="quick" role="group" aria-label="${t('tx2.whyQ')}"><button type="button" data-sellstill="yes" aria-pressed="${still === 'yes'}">${t('tx2.stillYes')}</button><button type="button" data-sellstill="no" aria-pressed="${still === 'no'}">${t('tx2.stillNo')}</button></div>
      <p class="small muted" style="margin:6px 0 0">${t(still === 'yes' ? 'tx2.stillYesTip' : still === 'no' ? 'tx2.stillNoTip' : 'tx2.whyTip')}</p></div>` : `<div class="card sellwhy"><p class="small muted" style="margin:0">${t('tx2.noWhy')}</p></div>`}
    <button class="btn" type="button" id="sellgo" data-sellgo>${t('tx2.sellBtn')}</button>
    <p class="disclaimer" style="padding:0">${t('tx2.sellNote')}</p></div>`;
}
function sellOutHTML(kind, s, q){
  const n = kind === 'stock' ? Math.floor(+q) : +q, ok = n > 0 && n <= s.q + 1e-9;
  if (!ok) return `<p class="hint bad">${t('tx2.qtyBad', {n:fmtQ(s.q), u:unitOf(kind)})}</p>`;
  const a = n * s.px, g = a - n * s.avg;
  return `<div class="askv"><span>${t('tx2.get')}</span><b class="num">≈ ${nf(a)} ${t('pt.baht')}</b></div>
    <div class="askv"><span>${t('tx2.gain')}</span><b class="num ${g > 0.004 ? 'up' : g < -0.004 ? 'down' : ''}">${g > 0.004 ? '+' : ''}${nf(g)} ${t('pt.baht')}</b></div>`;
}

/* ---------- transactions screen ---------- */
function txRowHTML(x){
  const k = txKindOf(x), px = txUnitPx(x), name = txName(x);
  const open = x.t === 'stock' && IPOS[x.id] ? `data-open="${x.id}"` : x.t === 'fund' && FUNDS[x.id] ? `data-fund="${x.id}"` : '';
  const why = k === 'buy' ? (journal().find(j => j.d === x.d && j.t === x.t && j.id === x.id && j.why) || {}).why : '';
  const lines = [];
  if (k === 'money') lines.push(esc(x.m));
  else if (x.q > 0 && px && x.t !== 'fund') lines.push(t(k === 'sell' ? 'tx2.lineSell' : 'tx2.lineBuy', {q:fmtQ(x.q), u:unitOf(x.t, x.unitLabel), px:nf(px)}));
  else lines.push(t('tx2.lineFund', {a:nf(x.a)}));
  if (k === 'sell') lines.push(`<span class="${x.gain > 0 ? 'up' : x.gain < 0 ? 'down' : ''}">${t('tx2.gainShort', {g:(x.gain > 0 ? '+' : '') + nf(x.gain || 0)})}</span>`);
  const note = why ? `<small class="tx2why">${t('tx2.why', {w:esc(why)})}</small>` : k === 'sell' && x.still ? `<small class="tx2why">${t('tx2.stillWas.' + x.still)}</small>` : '';
  const sign = k === 'sell' || x.k === 'in' ? '+' : '−';
  const title = k === 'money' ? t(x.k === 'in' ? 'pt.moneyIn' : 'pt.moneyOut') : t('tx2.k.' + k) + ' · ' + esc(name || x.m);
  return `<${open ? 'button type="button"' : 'div'} class="tx2row ${open ? '' : 'static'}" ${open}><span class="txi k-${k}" aria-hidden="true">${k === 'money' ? (x.k === 'in' ? '+' : '↑') : t('pt.ic.' + (x.t === 'stock' || x.t === 'fund' ? x.t : 'gold'))}</span>
    <span class="tx2id"><b>${title}</b><em>${lines.join(' · ')}</em>${note}</span>
    <span class="tx2amt num ${sign === '+' ? 'up' : ''}">${sign}${nf(x.a)}</span></${open ? 'button' : 'div'}>`;
}
function txScreen2(){
  const w = walletState(), months = txMonths(w.tx);
  const kind = TX_KINDS.includes(state.txk2) ? state.txk2 : state.txf === 'buy' ? 'buy' : 'all';
  const asset = TX_ASSETS.includes(state.txa) ? state.txa : 'all';
  const month = state.txm === 'all' || months.includes(state.txm) ? state.txm : months[0] || 'all';
  const sum = txSum(w.tx, month), rows = txFilter(w.tx, {kind, asset, month});
  const mLabel = m => m === 'all' ? t('tx2.allMonths') : fmtD(m + '-01').replace(/^1\s/, '');
  let last = '', list = '';
  rows.forEach((x, i) => { if (x.d !== last){ list += `${i ? '</div>' : ''}<h3 class="txday">${fmtD(x.d)}</h3><div class="tx2list">`; last = x.d; } list += txRowHTML(x); });
  if (rows.length) list += '</div>';
  const chips = (attr, keys, cur, lab, aria) => `<div class="cats" role="group" aria-label="${aria}">${keys.map(k => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}">${lab(k)}</button>`).join('')}</div>`;
  return pageTop(t('tx2.title'), t('pt.sim')) + `
    <div class="tx2sum" aria-label="${t('tx2.sumAria', {m:mLabel(month)})}">
      <div><span>${t('tx2.bought')}</span><b class="num">${nf(sum.buy)}</b></div>
      <div><span>${t('tx2.soldSum')}</span><b class="num">${nf(sum.sell)}</b></div>
      <div><span>${t('tx2.gainSum')}</span><b class="num ${sum.gain > 0 ? 'up' : sum.gain < 0 ? 'down' : ''}">${sum.gain > 0 ? '+' : ''}${nf(sum.gain)}</b></div></div>
    <p class="tx2cash">${t('tx2.cashNow', {n:nf(w.bal)})}</p>
    ${chips('data-txk2', TX_KINDS, kind, k => t('tx2.f.' + k), t('pt.txFilter'))}
    ${chips('data-txa', TX_ASSETS, asset, k => t('tx2.a.' + k), t('tx2.assetAria'))}
    ${months.length > 1 ? chips('data-txm', ['all', ...months], month, mLabel, t('tx2.monthAria')) : ''}
    ${rows.length ? list : emptyCard(t('pt.noTx'), t(kind === 'sell' ? 'tx2.noSell' : 'pt.noTxCat'))}
    <button type="button" class="duecard" data-as-list style="margin:16px 16px 0"><b>${t('tx2.auto')}</b><small>${t('tx2.autoSub')}</small></button>
    <p class="disclaimer">${t('tx2.note')}</p>`;
}

if (typeof PORT_SCREENS !== 'undefined'){ PORT_SCREENS.tx = txScreen2; PORT_SCREENS.sell = sellScreen; }

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  const keep = fn => { const app = document.getElementById('app'), y = app.scrollTop; fn(); rerender(true); app.scrollTop = y; };
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-sell],[data-sellq],[data-sellstill],[data-sellgo],[data-txk2],[data-txa],[data-txm]') : null;
    if (!el) return;
    if (el.dataset.sell){ const [k, id] = el.dataset.sell.split(':'); e.stopPropagation(); return go({screen:'sell', sellK:k, sellId:id, sellQ:null, sellStill:null, sdone:null, back:{screen:state.screen, pt:state.pt}}); }
    if (state.screen === 'tx'){
      if (el.dataset.txk2) return keep(() => { state.txk2 = el.dataset.txk2; });
      if (el.dataset.txa) return keep(() => { state.txa = el.dataset.txa; });
      if (el.dataset.txm) return keep(() => { state.txm = el.dataset.txm; });
    }
    if (state.screen !== 'sell') return;
    const inp = document.getElementById('sellq');
    if (el.dataset.sellq){ inp.value = el.dataset.sellq; state.sellQ = +el.dataset.sellq; inp.dispatchEvent(new Event('input', {bubbles:true})); return; }
    if (el.dataset.sellstill) return keep(() => { state.sellStill = el.dataset.sellstill; state.sellQ = +inp.value; });
    if (el.hasAttribute('data-sellgo')){
      const kind = state.sellK === 'gold' ? 'gold' : 'stock', id = kind === 'gold' ? 'gold' : state.sellId;
      const w = walletState(), p = port();
      const res = sellApply({kind, id, q:inp.value, still:state.sellStill}, w, p, SELL_PRICES, todayISO());
      if (typeof res === 'string'){ toast(t('tx2.err.' + res)); return; }
      w.tx = w.tx.slice(0, 80); saveWallet(); savePort();
      state.sdone = res; rerender(); document.getElementById('app').scrollTop = 0;
    }
  });
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'sellq' || state.screen !== 'sell') return;
    const kind = state.sellK === 'gold' ? 'gold' : 'stock', s = sellQuote(kind, kind === 'gold' ? 'gold' : state.sellId, port(), SELL_PRICES);
    if (!s) return;
    state.sellQ = +e.target.value;
    document.getElementById('sellout').innerHTML = sellOutHTML(kind, s, e.target.value);
    const n = kind === 'stock' ? Math.floor(+e.target.value) : +e.target.value;
    document.getElementById('sellgo').disabled = !(n > 0 && n <= s.q + 1e-9);
  });
}
