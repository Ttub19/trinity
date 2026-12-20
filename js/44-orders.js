/* ================= orders at a price you set (limit orders), demo money =================
   Thai stocks only, and only those with real daily prices (LIVE.hist from data/eod.csv, Yahoo Finance).
   An order waits for a trading day AFTER the latest day the app had when it was placed (o.asof):
   - a buy fills on the first such day whose low is at or below the price, at the lower of that day's open and the price
   - a sell fills on the first such day whose high is at or above the price, at the higher of that day's open and the price
   The app's prices change only when the team saves new data (tools/snapshot.mjs), so an order placed today is checked then.
   Money for a buy (price x shares + fee) and shares for a sell are set aside until the order fills or is cancelled.
   A price that can be met now (buy at or above the latest price, sell at or below it) is not kept as an order:
   it trades now at the latest price, like the normal buy and sell. */
const ORD_KEY = 'trinity.orders.v1';
function orders(){
  if (!Array.isArray(state.orders)){
    let v = []; try { v = JSON.parse(localStorage.getItem(ORD_KEY)) || []; } catch(e){ v = []; }
    state.orders = Array.isArray(v) ? v.filter(o => o && typeof o === 'object') : [];
  }
  return state.orders;
}
function saveOrders(){ try { localStorage.setItem(ORD_KEY, JSON.stringify((state.orders || []).slice(0, 60))); } catch(e){} }
const ordR2 = n => Math.round(n * 100) / 100;
const ordOpen = list => (list || orders()).filter(o => o.st === 'open');
const ordHeldCash = list => ordR2(ordOpen(list).filter(o => o.side === 'buy').reduce((s, o) => s + (+o.hold || 0), 0));
const ordHeldQty = (id, list) => ordOpen(list).filter(o => o.side === 'sell' && o.id === id).reduce((s, o) => s + o.q, 0);
const ordFee = gross => ordR2(gross * (typeof FEE === 'number' ? FEE : 0.00062));
/* a price that can be met now: buy at or above the latest price, sell at or below it */
const ordNow = (side, lim, px) => side === 'buy' ? lim >= px : lim <= px;
/* the fill price of order o on day bar x {d,o,h,l,v}, or null */
function ordFillPx(o, x){
  if (!o || !x || !(x.l > 0) || !(x.h > 0)) return null;
  const op = x.o > 0 ? x.o : x.v;
  if (o.side === 'buy') return x.l <= o.lim ? Math.min(op, o.lim) : null;
  return x.h >= o.lim ? Math.max(op, o.lim) : null;
}
/* the first trading day after the order's day that fills it: {d, px}, or null */
function ordCheck(o, bars){
  for (const x of bars || []) if (x.d > o.asof){ const px = ordFillPx(o, x); if (px != null) return {d:x.d, px:ordR2(px)}; }
  return null;
}
/* place an order (changes only `list`). Returns the order, or an error key:
   'qty' (not a whole number of shares above 0), 'lim' (price not above 0), 'cash' (not enough free money),
   'shares' (not enough shares that are not already set aside) */
function ordPlace({side, id, tk, q, lim, why}, w, p, list, asof, d){
  q = Math.floor(+q); lim = Math.round(+lim * 100) / 100;
  if (!(q >= 1)) return 'qty';
  if (!(lim > 0)) return 'lim';
  side = side === 'sell' ? 'sell' : 'buy';
  const gross = ordR2(q * lim), hold = side === 'buy' ? ordR2(gross + ordFee(gross)) : 0;
  if (side === 'buy' && w.bal - ordHeldCash(list) < hold - 1e-9) return 'cash';
  if (side === 'sell'){ const h = p.stocks[id]; if (!h || h.q - ordHeldQty(id, list) < q) return 'shares'; }
  const o = {n:Date.now() * 1000 + list.length, d, asof, side, id, tk, q, lim, hold, st:'open'};
  if (why && String(why).trim()) o.why = String(why).trim().slice(0, 200);
  list.unshift(o);
  return o;
}
function ordCancel(n, list){ const o = (list || orders()).find(x => x.n === n && x.st === 'open'); if (!o) return false; o.st = 'cancel'; return true; }
/* check every open order (oldest first) against the daily prices `hist` ({TICKER:[bars]}) and trade the ones that fill.
   Changes list, w (wallet) and p (holdings). Returns [{o, row}] for fills and [{o, why}] for orders cancelled because the
   money or shares were gone by then. */
function ordSettle(list, w, p, hist){
  const done = [];
  ordOpen(list).slice().reverse().forEach(o => {
    const f = ordCheck(o, hist && hist[o.tk]); if (!f) return;
    let row;
    if (o.side === 'buy'){
      const gross = ordR2(o.q * f.px), amt = ordR2(gross + ordFee(gross));
      if (w.bal < amt - 1e-9){ o.st = 'cancel'; o.why2 = 'cash'; done.push({o, why:'cash'}); return; }
      w.bal = ordR2(w.bal - amt);
      const h = p.stocks[o.id] || {q:0, cost:0}; h.q += o.q; h.cost = ordR2(h.cost + amt); p.stocks[o.id] = h;
      row = {d:f.d, k:'out', a:amt, t:'stock', id:o.id, q:o.q, px:f.px, lim:o.lim,
        m:typeof t === 'function' ? t('pt.txBuy', {kind:t('pt.k.stock'), name:o.tk, qty:' ' + o.q + ' ' + t('pt.unitShare')}) : ''};
      w.tx.unshift(row);
    } else {
      row = typeof sellApply === 'function' ? sellApply({kind:'stock', id:o.id, q:o.q}, w, p, {stock:() => f.px}, f.d) : 'none';
      if (typeof row === 'string'){ o.st = 'cancel'; o.why2 = 'shares'; done.push({o, why:'shares'}); return; }
      row.lim = o.lim;
    }
    o.st = 'done'; o.fd = f.d; o.px = f.px;
    done.push({o, row});
  });
  return done;
}
/* run after new daily prices are read (js/25-data.js): trade what filled, save, and say so once */
function ordSettleNow(){
  if (typeof LIVE === 'undefined' || !LIVE.hist || !ordOpen().length) return [];
  const w = walletState(), p = port(), res = ordSettle(orders(), w, p, LIVE.hist);
  if (!res.length) return res;
  res.forEach(({o, row}) => { if (row && o.side === 'buy' && o.why){ journal().unshift({d:o.fd, t:'stock', id:o.id, name:o.tk, q:o.q, amt:row.a, why:o.why, ans:null}); } });
  if (res.some(r => r.row && r.o.side === 'buy' && r.o.why)) saveJournal();
  w.tx = w.tx.slice(0, 80); saveWallet(); savePort(); saveOrders();
  const filled = res.filter(r => r.row).length, dropped = res.length - filled;
  if (typeof toast === 'function') setTimeout(() => toast([filled ? t('od.filledN', {n:filled}) : '', dropped ? t('od.droppedN', {n:dropped}) : ''].filter(Boolean).join(' · ')), 400);
  return res;
}

/* ---------- order type on the buy and sell screens ---------- */
function ordCanLimit(tk){
  return typeof LIVE !== 'undefined' && !!(LIVE.hist && LIVE.hist[tk] && LIVE.hist[tk].length && LIVE.histAsof)
    && !(typeof isStockMock === 'function' && isStockMock(tk));
}
/* this screen keeps a waiting order (not a trade now) */
const ordWaiting = (side, px) => state.otype === 'lim' && state.lim > 0 && !ordNow(side, state.lim, px);
/* the price this screen trades at: a waiting order's price, otherwise the latest price */
const ordPx = (side, px) => ordWaiting(side, px) ? state.lim : px;
function ordHint(side, lim, px){
  if (!(lim > 0)) return t('od.hintEmpty');
  return ordNow(side, lim, px) ? t(side === 'buy' ? 'od.nowBuy' : 'od.nowSell', {p:nf(px)}) : t(side === 'buy' ? 'od.waitBuy' : 'od.waitSell', {p:nf(lim)});
}
function ordTypeCard(side, tk, px){
  if (!ordCanLimit(tk)) return '';
  const bar = LIVE.hist[tk][LIVE.hist[tk].length - 1], on = state.otype === 'lim';
  return `<div class="card ordcard"><b>${t('od.type')}</b>
    <div class="pcMode wide" role="group" aria-label="${t('od.type')}"><button type="button" data-otype="mkt" aria-pressed="${!on}">${t('od.mkt')}</button><button type="button" data-otype="lim" aria-pressed="${on}">${t('od.lim')}</button></div>
    <div id="limbox" ${on ? '' : 'hidden'}><label for="limpx">${t(side === 'buy' ? 'od.limBuy' : 'od.limSell')}</label>
      <div class="amtinput"><input id="limpx" type="number" inputmode="decimal" min="0.01" step="0.01" value="${state.lim > 0 ? state.lim : ''}" placeholder="${nf(px)}" data-side="${side}" data-px="${px}"></div>
      <p class="hintline num">${t('od.dayRange', {d:fmtD(bar.d), o:nf(bar.o), l:nf(bar.l), h:nf(bar.h), c:nf(bar.v)})}</p>
      <p class="hintline" id="limhint" aria-live="polite">${ordHint(side, state.lim, px)}</p></div></div>`;
}
/* "order placed" card for the buy and sell screens */
function ordPlacedHTML(o){
  return `<div class="card done">${typeof DONE_SVG !== 'undefined' ? DONE_SVG : ''}<h3>${t('od.placed')}</h3>
    <p class="num">${t('od.placedLine', {side:t('tx2.k.' + o.side), tk:esc(o.tk), q:o.q, p:nf(o.lim)})}</p>
    <p class="small muted">${t(o.side === 'buy' ? 'od.placedNoteBuy' : 'od.placedNoteSell', {d:fmtD(o.asof), n:nf(o.hold)})}</p>
    <div class="openbtns"><button class="btn" type="button" data-gotx>${t('od.seeOpen')}</button></div></div>`;
}
/* waiting orders, at the top of the transactions page */
function ordListHTML(){
  const open = ordOpen(); if (!open.length) return '';
  return `<section class="card ordlist" aria-label="${t('od.openTitle', {n:open.length})}"><b>${t('od.openTitle', {n:open.length})}</b>
    ${open.map(o => `<div class="ordrow"><span class="tx3l"><span class="tx3h"><span class="tx3k k-${o.side}">${t('tx2.k.' + o.side)}</span> <b>${esc(o.tk)}</b> <span class="num">${t('od.rowLine', {q:o.q, p:nf(o.lim)})}</span></span>
      <small class="muted">${t('od.rowSub', {d:fmtD(o.d)})}${o.side === 'buy' ? ' · ' + t('od.rowHold', {n:nf(o.hold)}) : ''}</small></span>
      <button type="button" class="aspill" data-ordcancel="${o.n}" aria-label="${t('od.cancelAria', {tk:esc(o.tk)})}">${t('od.cancel')}</button></div>`).join('')}
    <p class="small muted" style="margin:6px 0 0">${t('od.openNote', {d:LIVE.histAsof ? fmtD(LIVE.histAsof) : '–'})}</p></section>`;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  /* the buy (#qty) and sell (#sellq) screens repaint their totals on their own input event */
  const ordRepaint = () => { const q = document.getElementById('qty') || document.getElementById('sellq'); if (q) q.dispatchEvent(new Event('input', {bubbles:true})); };
  document.addEventListener('click', e => {
    const el = e.target.closest ? e.target.closest('[data-otype],[data-ordcancel]') : null;
    if (!el) return;
    if (el.dataset.otype){
      state.otype = el.dataset.otype === 'lim' ? 'lim' : 'mkt';
      el.parentNode.querySelectorAll('[data-otype]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
      const box = document.getElementById('limbox'); if (box) box.hidden = state.otype !== 'lim';
      if (state.otype === 'lim'){ const i = document.getElementById('limpx'); if (i){ if (!(state.lim > 0)){ i.value = i.placeholder; state.lim = +i.placeholder; } i.focus(); i.dispatchEvent(new Event('input', {bubbles:true})); return; } }
      return ordRepaint();
    }
    if (el.dataset.ordcancel && ordCancel(+el.dataset.ordcancel)){ saveOrders(); toast(t('od.cancelled')); const app = document.getElementById('app'), y = app.scrollTop; rerender(true); app.scrollTop = y; }
  });
  document.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'limpx') return;
    state.lim = Math.round((+e.target.value || 0) * 100) / 100;
    const h = document.getElementById('limhint'); if (h) h.textContent = ordHint(e.target.dataset.side, state.lim, +e.target.dataset.px);
    ordRepaint();
  });
}
if (typeof rerender === 'function' && typeof document !== 'undefined' && document.getElementById && document.getElementById('app')) rerender(true);
