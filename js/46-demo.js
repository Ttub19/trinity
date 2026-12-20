/* Sample portfolio for demos (account page row, or open the app with ?demo): buys 2 stocks, 1 fund and a little
   gold with the demo wallet, so every page has something to show. Runs once per device; it is all demo money. */
const DEMO_KEY = 'trinity.demo.v1';
function demoBuys(){
  const tk = k => Object.keys(IPOS).find(x => IPOS[x].ticker === k);
  const fund = Object.keys(FUNDS).find(x => FUNDS[x].code === 'K-SET50') || Object.keys(FUNDS)[0];
  const r2 = v => Math.round(v * 100) / 100;
  const gold = LIVE.gold && LIVE.gold.barSell ? r2(LIVE.gold.barSell * 0.01) : 500;
  return [
    {t:'stock', id:tk('CPALL'), q:5, why:t('demo.why')},
    {t:'stock', id:tk('ADVANC'), q:1},
    {t:'fund', id:fund, q:0, amt:500},
    {t:'gold', id:'gold', q:0.01, amt:gold}
  ].filter(b => b.id).map(b => ({...b, amt:b.amt != null ? b.amt : r2(pxOf(b.id) * b.q),
    name:b.t === 'stock' ? IPOS[b.id].ticker : b.t === 'fund' ? FUNDS[b.id].code : 'gold'}));
}
/* 'done', 'already' (loaded before on this device) or 'cash' (not enough demo money) */
function demoSeed(){
  if (LS.get(DEMO_KEY, '') === 'done') return 'already';
  const buys = demoBuys(), need = buys.reduce((a, b) => a + b.amt, 0);
  if (walletState().bal < need) return 'cash';
  buys.forEach(b => recordBuy(b));
  LS.set(DEMO_KEY, 'done');
  return 'done';
}
function demoRun(){
  const r = demoSeed();
  toast(t(r === 'done' ? 'demo.done' : r === 'already' ? 'demo.already' : 'demo.noCash'));
  if (r === 'done') go({screen:'port', pt:'all', back:null});
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-demoseed]')) demoRun(); });
  if (typeof location !== 'undefined' && /[?&]demo\b/.test(location.search)) setTimeout(demoRun, 0);
}
