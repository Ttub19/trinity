/* ================= simulated buy (idea demo: no real order is ever sent) ================= */
const BUDGET = 2000;          // monthly budget the user set for themselves (simulated)
const FEE = 0.00062;          // simulated fee rate: 0.062% of the trade value
function openBuy(id, from, reel, dir){
  if (!quizPassed()){ go({screen:'quiz', qi:0, qa:null, qord:null, quizNext:{buyStock:true, id, from, reel}, back:from === 'reels' ? {screen:'reels', reel} : {screen:'ipo', ipo:id, tab:'summary'}}); return; }
  const p = IPOS[id].simPrice;
  Object.assign(state, {screen:'buy', ipo:id, from, reel: reel ?? state.reel, qty: Math.max(1, Math.floor(1000 / p)), done:false, ack:false, otype:'mkt', lim:null, order:null});
  rerender();
  const app = document.getElementById('app');
  app.classList.remove('slide-l', 'slide-r'); void app.offsetWidth; app.classList.add(dir === 'r' ? 'slide-r' : 'slide-l');
}
/* demo money already spent on buys this calendar month (manual buys and auto-save rounds), so the budget bar counts both */
function monthSpent(){
  if (typeof walletState !== 'function') return 0;
  const m = (typeof todayISO === 'function' ? todayISO() : new Date().toISOString()).slice(0, 7);
  return Math.round(walletState().tx.filter(x => x.k === 'out' && String(x.d).slice(0, 7) === m).reduce((s, x) => s + (+x.a || 0), 0) * 100) / 100;
}
/* px: the price per share (default the latest price; a waiting order's own price, js/44-orders.js) */
function buyTotals(ipo, q, px = ipo.simPrice){
  const gross = px * q, fee = Math.round(gross * FEE * 100) / 100;
  return {gross, fee, total: gross + fee};
}
function buyScreen(ipo){
  const q = state.qty, tot = buyTotals(ipo, q), warn = ipo.signals, na = Object.values(ipo.checks).filter(x => x === 'na').length;
  const backLabel = state.from === 'reels' ? t('buy.backReel') : t('buy.backCard');
  const head = `
    <div class="topbar"><button class="back" type="button" data-buyback aria-label="${backLabel}"><svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="chip sim">${t('buy.simChip')}</span></div>
    <div class="buyhead"><div class="m">${esc(ipo.brand)} · ${ipo.ticker} · ${ipo.market}</div><h2>${t('buy.title', {tk:ipo.ticker})}</h2>
      <div class="price"><b class="num">${ipo.simPrice.toFixed(2)}</b><span>${(typeof isStockMock === "function" && !isStockMock(ipo.ticker)) ? t(state.mdata && state.mdata.mode === 'real' ? 'buy.unitReal' : 'buy.unitLocal') : t('buy.unitMock')}</span></div></div>`;
  if (state.done === 'order' && state.order) return head + `<div class="buywrap">${ordPlacedHTML(state.order)}
      <button class="textbtn" type="button" data-buyback>${backLabel}</button></div>`;
  if (state.done) return head + `
    <div class="buywrap"><div class="card done">
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--good-soft)"/><path d="M17 29l7.5 7.5L39 21" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h3>${t('buy.sent')}</h3>
      <p class="num">${t('buy.sentLine', {tk:ipo.ticker, q:fmt(q), p:ipo.simPrice.toFixed(2), total:fmt(tot.total)})}</p>
      <p class="small muted">${t('buy.simNote')}</p>
      <p class="num" style="margin:0">${t('buy.balLeft', {bal:nf(walletState().bal)})}</p>
      <button class="btn" type="button" data-goport="stock">${t('buy.toPort')}</button>
      <button class="textbtn" type="button" data-buyback>${backLabel}</button>
    </div></div>`;
  return head + `
    <div class="buywrap">
      <div class="card riskmini">${ring(ipo, 64)}<div><b>${t('buy.read6')}</b>
        ${warn.length ? `<ul>${warn.map(sg => `<li>${esc(sg.title)}</li>`).join('')}</ul>` : `<p class="ok">${t('buy.noWarn')}</p>`}
        ${na ? `<p class="hintline">${t('buy.naN', {n:na})}</p>` : ''}
        <button class="textbtn" type="button" data-open="${ipo.id}" style="margin-top:2px">${t('buy.readCard')}</button></div></div>
      ${typeof bahtCard === 'function' ? bahtCard(ipo.simPrice, FEE) : ''}
      ${typeof ordTypeCard === 'function' ? ordTypeCard('buy', ipo.ticker, ipo.simPrice) : ''}
      <div class="card"><label for="qty"><b>${t('buy.qty')}</b></label>
        <div class="qty"><button type="button" data-step="-1" aria-label="${t('buy.less')}">−</button><input id="qty" type="number" inputmode="numeric" min="1" step="1" value="${q}"><button type="button" data-step="1" aria-label="${t('buy.more')}">+</button></div>
        <div class="quick">${[1, 10, 100].map(n => `<button type="button" data-setq="${n}">${t('buy.nShares', {n})}</button>`).join('')}<button type="button" data-setq="${Math.max(1, Math.floor(1000 / ipo.simPrice))}">${t('buy.about1000')}</button></div>
        <p class="hintline" id="oddlot"></p>
      </div>
      <div class="card">
        <div class="metric"><span>${t('buy.gross')}</span><b class="num" id="t-gross"></b></div>
        <div class="metric"><span>${t('buy.fee')}</span><b class="num" id="t-fee"></b></div>
        <div class="metric"><span><b>${t('buy.total')}</b></span><b class="num" id="t-total" style="font-size:20px"></b></div>
        <p class="hintline gzLife" id="t-life"></p>
        <p class="hintline" style="margin-top:12px">${t('buy.budget', {b:fmt(BUDGET)})}</p>${monthSpent() > 0 ? `<p class="hintline">${t('ux.spent', {n:fmt(monthSpent())})}</p>` : ''}
        <div class="budget" id="budget" role="img"><i></i></div>
        <p class="hintline" id="budgetnote"></p>
      </div>
      ${typeof whatIfCard === 'function' ? whatIfCard({amount:tot.gross, fixed:true}) : ''}
      ${ipo.low52 ? `<p class="hintline" style="margin:-4px 4px 0">${t('buy.low52', {p:nf(ipo.low52)})}</p>` : ''}
      ${whyBox(' ' + ipo.ticker)}
      <label class="ack"><input type="checkbox" id="ack" ${state.ack ? 'checked' : ''}><span>${t('buy.ack', {tk:ipo.ticker})}</span></label>
      <button class="btn confirm" type="button" id="confirmbuy" disabled>${t('buy.confirm')}</button>
      <p class="disclaimer" style="padding:0;margin:0">${t('buy.disclaimer')}</p>
    </div>`;
}
function bindBuy(){
  const app = document.getElementById('app'), ipo = IPOS[state.ipo];
  /* back walks the browser history (like swipe-back and every other page), so it returns to the page that opened the buy.
     Opening the stock page as a new page here made its own back arrow return to this buy screen again. */
  const back = () => navBack(state.from === 'reels' ? {screen:'reels', reel:state.reel} : {screen:'ipo', ipo:ipo.id, tab:'summary'});
  app.querySelectorAll('[data-buyback]').forEach(b => b.addEventListener('click', back));
  const input = document.getElementById('qty'); if (!input) return;
  const ack = document.getElementById('ack'), btn = document.getElementById('confirmbuy');
  const waiting = () => typeof ordWaiting === 'function' && ordCanLimit(ipo.ticker) && ordWaiting('buy', ipo.simPrice);
  const paintTotals = () => {
    const q = state.qty, tot = buyTotals(ipo, q, waiting() ? state.lim : ipo.simPrice);
    document.getElementById('t-gross').textContent = t('buy.baht', {n:fmt(tot.gross)});
    document.getElementById('t-fee').textContent = t('buy.baht', {n:fmt(tot.fee)});
    document.getElementById('t-total').textContent = t('buy.baht', {n:fmt(tot.total)});
    const used = monthSpent() + tot.total, pct = Math.min(100, used / BUDGET * 100), bar = document.getElementById('budget');
    bar.querySelector('i').style.width = pct + '%'; bar.classList.toggle('over', used > BUDGET);
    bar.setAttribute('aria-label', t('buy.budgetAria', {p:Math.round(used / BUDGET * 100)}));
    document.getElementById('budgetnote').textContent = used > BUDGET ? t('buy.over', {n:fmt(used - BUDGET)}) : t('buy.under', {n:fmt(BUDGET - used)});
    document.getElementById('oddlot').textContent = q < 100 ? t('buy.odd') : t('buy.board');
    const short = !balanceOK(tot.total);
    if (short) document.getElementById('budgetnote').textContent = shortMsg(tot.total) + ' ' + t('buy.topup');
    if (typeof wiSetAmount === 'function') wiSetAmount(tot.gross);
    if (typeof lifeText === 'function') document.getElementById('t-life').textContent = lifeText(tot.total);
    btn.disabled = !(ack.checked && q >= 1) || short;
    btn.textContent = waiting() ? t('od.buyBtn', {p:nf(state.lim)}) : t('buy.confirm');
  };
  const setQ = n => { state.qty = Math.max(1, Math.min(100000, Math.floor(n) || 1)); input.value = state.qty; paintTotals(); };
  input.addEventListener('input', () => { const n = parseInt(input.value, 10); if (n >= 1){ state.qty = Math.min(100000, n); paintTotals(); } });
  input.addEventListener('blur', () => setQ(parseInt(input.value, 10)));
  app.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => setQ(state.qty + +b.dataset.step)));
  app.querySelectorAll('[data-setq]').forEach(b => b.addEventListener('click', () => setQ(+b.dataset.setq)));
  ack.addEventListener('change', () => { state.ack = ack.checked; paintTotals(); });
  btn.addEventListener('click', () => {
    if (waiting()){
      /* a price below the latest one: keep it as a waiting order (js/44-orders.js) */
      const o = ordPlace({side:'buy', id:ipo.id, tk:ipo.ticker, q:state.qty, lim:state.lim, why:document.getElementById('why').value}, walletState(), port(), orders(), LIVE.histAsof, todayISO());
      if (typeof o === 'string'){ toast(t('od.e.' + o)); return; }
      saveOrders(); state.order = o; state.done = 'order'; rerender(); return;
    }
    const tt = buyTotals(ipo, state.qty); if (!balanceOK(tt.total)){ toast(shortMsg(tt.total)); return; }
    recordBuy({t:'stock', id:ipo.id, name:ipo.ticker, q:state.qty, unitLabel:'หุ้น', amt:Math.round(tt.total * 100) / 100, why:document.getElementById('why').value});
    state.done = true; rerender(); });
  bindWhy(app);
  paintTotals();
}

