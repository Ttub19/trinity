/* Demo selling and the transactions screen helpers (js/42-tx.js). */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/42-tx.js']);
const fn = n => vm.runInContext(n, c);
const prices = {stock:id => ({cpall:55, kbank:150})[id], gold:() => 50000};
const fresh = () => ({w:{bal:100, tx:[]}, p:{stocks:{cpall:{q:20, cost:1010}, kbank:{q:3, cost:450}}, funds:{x:{amt:500}}, gold:{w:0.02, cost:1002}}});

let {w, p} = fresh();
const q = c.sellQuote('stock', 'cpall', p, prices);
check('quote: units, average cost, price', q.q === 20 && q.avg === 50.5 && q.px === 55);
check('a fund with no units (bought before NAV) cannot be sold', c.sellQuote('fund', 'x', p, {...prices, fund:() => ({nav:10, date:'2026-12-17'})}) === null);
check('nothing held gives null', c.sellQuote('stock', 'nope', p, prices) === null);

let row = c.sellApply({kind:'stock', id:'cpall', q:10, still:'yes'}, w, p, prices, '2026-12-20');
check('sell 10 of 20: cash in 550', w.bal === 650 && row.a === 550);
check('realised gain at average cost: (55 - 50.5) x 10 = 45', row.gain === 45);
check('holding keeps half the cost', p.stocks.cpall.q === 10 && p.stocks.cpall.cost === 505);
check('history row: kind, price, units, answer', w.tx[0] === row && row.k === 'sell' && row.px === 55 && row.q === 10 && row.still === 'yes');
c.sellApply({kind:'stock', id:'cpall', q:10}, w, p, prices, '2026-12-20');
check('selling all removes the holding', !p.stocks.cpall);
check('selling more than held is refused', c.sellApply({kind:'stock', id:'kbank', q:4}, w, p, prices, 'd') === 'qty' && p.stocks.kbank.q === 3);
check('zero is refused', c.sellApply({kind:'stock', id:'kbank', q:0}, w, p, prices, 'd') === 'qty');
check('shares are whole numbers', c.sellApply({kind:'stock', id:'kbank', q:1.7}, w, p, prices, 'd').q === 1);
check('a loss is negative: (150 - 150) = 0', w.tx[0].gain === 0);
check('nothing held: none', c.sellApply({kind:'stock', id:'cpall', q:1}, w, p, prices, 'd') === 'none');

({w, p} = fresh());
const g = c.sellApply({kind:'gold', id:'gold', q:0.01, still:'maybe'}, w, p, prices, '2026-12-21');
check('gold sells at the buy-back price', g.a === 500 && g.px === 50000);
check('gold gain: 500 - 501 = -1', g.gain === -1);
check('gold weight and cost go down', p.gold.w === 0.01 && p.gold.cost === 501);
check('unknown answer stored as null', g.still === null);
c.sellApply({kind:'gold', id:'gold', q:0.01}, w, p, prices, 'd');
check('all gold sold resets to zero', p.gold.w === 0 && p.gold.cost === 0);

const tx = [
  {d:'2026-12-21', k:'sell', a:500, t:'gold', q:0.01, px:50000, gain:-1},
  {d:'2026-12-20', k:'sell', a:550, t:'stock', id:'cpall', q:10, px:55, gain:45},
  {d:'2026-12-02', k:'out', a:1010, t:'stock', id:'cpall', q:20},
  {d:'2026-11-30', k:'wd', a:100},
  {d:'2026-11-10', k:'in', a:2000},
  {d:'2026-11-12', k:'out', a:500, t:'fund', id:'x', q:0}
];
check('months newest first', c.txMonths(tx).join() === '2026-12,2026-11');
const s = c.txSum(tx, '2026-12');
check('month summary: bought, sold, realised gain', s.buy === 1010 && s.sell === 1050 && s.gain === 44);
check('all months summary', c.txSum(tx, 'all').buy === 1510);
check('filter sells', c.txFilter(tx, {kind:'sell'}).length === 2);
check('filter money in/out', c.txFilter(tx, {kind:'money'}).length === 2);
check('filter stock in December', c.txFilter(tx, {asset:'stock', month:'2026-12'}).length === 2);
check('unit price from old rows: amount / units', fn('txUnitPx')(tx[2]) === 50.5);
check('stored unit price wins', fn('txUnitPx')(tx[1]) === 55);
check('fund rows have no unit price', fn('txUnitPx')(tx[5]) === null);
check('gain percent of cost: 45 on 505 = 8.9%', fn('txGainPct')({a:550, gain:45}) === 8.9);
check('loss percent', fn('txGainPct')({a:500, gain:-1}) === -0.2);
const h = [{k:'sell', still:null}, {k:'out'}];
check('answer a sell later', c.txSetStill(h, 0, 'no') && h[0].still === 'no');
check('buys cannot take an answer', !c.txSetStill(h, 1, 'yes') && h[1].still === undefined);
check('only yes or no', !c.txSetStill(h, 0, 'maybe') && h[0].still === 'no');
done();
