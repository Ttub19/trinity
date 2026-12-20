/* Candles and the 1-day chart (js/29-pricechart.js), selling funds (js/42-tx.js), orders at a set price (js/44-orders.js),
   intraday file check (js/25-data.js realIntra). Run: node tests/trade.test.js */
const vm = require('vm');
const {load, check, done} = require('./_load');
const t = (k, v) => k + (v ? JSON.stringify(v) : '');
const c = load(['js/29-pricechart.js', 'js/42-tx.js', 'js/44-orders.js'], {t, IPOS:{cpall:{ticker:'CPALL'}}, FUNDS:{}, LIVE:{}, FEE:0.00062});
const fn = n => vm.runInContext(n, c);

/* ---------- candles ---------- */
const bars = [{d:'2026-12-14', o:10, h:12, l:9, v:11}, {d:'2026-12-15', o:11, h:11.5, l:8, v:9}];
const svg = c.candleSVG(bars, 100, 50);
check('two candles: one up (green), one down (red)', (svg.match(/class="cu"/g) || []).length === 1 && (svg.match(/class="cd"/g) || []).length === 1);
check('wick of the first candle runs from the top (high 12) to the low 9 (lowest low of both is 8)', svg.includes('y1="0.0"') && svg.includes('y2="37.5"'));
check('bad bars are left out; fewer than 2 gives nothing', c.candleSVG([bars[0], {d:'x', o:0, h:1, l:1, v:1}], 100, 50) === '');
const wk = c.weekBars([{d:'2026-12-14', o:10, h:11, l:9, v:10.5}, {d:'2026-12-16', o:10.5, h:13, l:10, v:12}, {d:'2026-12-18', o:12, h:12.5, l:8.5, v:9}, {d:'2026-12-21', o:9, h:9.5, l:8, v:9.2}]);
check('weekly bars: Mon-Fri into one (open first, close last, highest high, lowest low)', wk.length === 2 && wk[0].o === 10 && wk[0].v === 9 && wk[0].h === 13 && wk[0].l === 8.5 && wk[1].d === '2026-12-21');

/* ---------- 1 day ---------- */
const ip = c.intraPath([['10:00', 50], ['12:30', 51], ['14:30', 50.5], ['16:30', 52]], 390, 100, 49);
check('1 day: x follows the clock (14:30 sits at 270 of 390 minutes)', ip.d.startsWith('M0.0 ') && ip.d.includes('L270.0 ') && ip.d.includes('L390.0 '));
check('1 day: yesterday\'s close widens the range and gets its own line', ip.ry === 100);
check('1 day: fewer than 2 points gives null', c.intraPath([['10:00', 50]], 390, 100, 49) === null);

/* ---------- selling funds ---------- */
const prices = {stock:() => 50, gold:() => 1, fund:id => id === 'k' ? {nav:12, date:'2026-12-17'} : null};
const w = {bal:0, tx:[]}, p = {stocks:{}, funds:{k:{amt:1500, u:100, ua:1000}, old:{amt:500}}, gold:{w:0, cost:0}};
const q = c.sellQuote('fund', 'k', p, prices);
check('fund quote: units, cost per unit, NAV and its date', q.q === 100 && q.avg === 10 && q.px === 12 && q.navDate === '2026-12-17');
check('fund without NAV or without units: cannot sell', c.sellQuote('fund', 'old', p, prices) === null && c.sellQuote('fund', 'none', p, prices) === null);
let row = c.sellApply({kind:'fund', id:'k', q:40}, w, p, prices, '2026-12-20');
check('sell 40 units at NAV 12: 480 in, gain 80', w.bal === 480 && row.a === 480 && row.gain === 80 && row.navDate === '2026-12-17');
check('fund keeps 60 units, their cost and the older money', p.funds.k.u === 60 && p.funds.k.ua === 600 && p.funds.k.amt === 1100);
c.sellApply({kind:'fund', id:'k', q:60}, w, p, prices, '2026-12-20');
check('all units sold: older money without units stays', !('u' in p.funds.k) && p.funds.k.amt === 500);
check('units to 4 decimals; more than held is refused', c.sellApply({kind:'fund', id:'k', q:1}, w, p, prices, 'd') === 'none');

/* ---------- orders at a set price ---------- */
check('buy fills when the day\'s low reaches the price, at the lower of open and price', c.ordFillPx({side:'buy', lim:50}, {o:51, h:52, l:49.5, v:51}) === 50 && c.ordFillPx({side:'buy', lim:50}, {o:49, h:50, l:48, v:49}) === 49);
check('buy does not fill above the price', c.ordFillPx({side:'buy', lim:50}, {o:51, h:52, l:50.25, v:51}) === null);
check('sell fills when the day\'s high reaches the price, at the higher of open and price', c.ordFillPx({side:'sell', lim:55}, {o:54, h:55.5, l:53, v:55}) === 55 && c.ordFillPx({side:'sell', lim:55}, {o:56, h:57, l:55, v:56}) === 56);
const hist = [{d:'2026-12-17', o:52, h:52, l:49, v:50}, {d:'2026-12-18', o:51, h:51.5, l:50.5, v:51}, {d:'2026-12-21', o:50.75, h:51, l:49.75, v:50}];
check('only days after the order\'s day count (the 17 Dec low is ignored)', JSON.stringify(c.ordCheck({side:'buy', lim:50, asof:'2026-12-18'}, hist)) === '{"d":"2026-12-21","px":50}');
check('no later day reaches the price: no fill', c.ordCheck({side:'buy', lim:49, asof:'2026-12-18'}, hist) === null);
check('a price that can be met now is not a waiting order', fn('ordNow')('buy', 51, 50.5) && !fn('ordNow')('buy', 50, 50.5) && fn('ordNow')('sell', 50, 50.5) && !fn('ordNow')('sell', 51, 50.5));

const list = [], w2 = {bal:10000, tx:[]}, p2 = {stocks:{cpall:{q:100, cost:5000}}, funds:{}, gold:{w:0, cost:0}};
const o1 = c.ordPlace({side:'buy', id:'cpall', tk:'CPALL', q:100, lim:50, why:'cheaper'}, w2, p2, list, '2026-12-18', '2026-12-20');
check('buy order sets aside price x shares + fee (5,000 + 3.10)', o1.hold === 5003.1 && o1.st === 'open' && fn('ordHeldCash')(list) === 5003.1);
check('second buy order beyond the free money is refused', c.ordPlace({side:'buy', id:'cpall', tk:'CPALL', q:100, lim:50}, w2, p2, list, '2026-12-18', 'd') === 'cash');
const o2 = c.ordPlace({side:'sell', id:'cpall', tk:'CPALL', q:60, lim:55}, w2, p2, list, '2026-12-18', '2026-12-20');
check('sell order sets aside shares', o2.st === 'open' && fn('ordHeldQty')('cpall', list) === 60);
check('more shares than are free is refused', c.ordPlace({side:'sell', id:'cpall', tk:'CPALL', q:41, lim:55}, w2, p2, list, '2026-12-18', 'd') === 'shares');
check('bad input is refused', c.ordPlace({side:'buy', id:'cpall', tk:'CPALL', q:0, lim:50}, w2, p2, list, 'a', 'd') === 'qty' && c.ordPlace({side:'buy', id:'cpall', tk:'CPALL', q:1, lim:0}, w2, p2, list, 'a', 'd') === 'lim');
check('nothing moves until a fill', w2.bal === 10000 && w2.tx.length === 0 && p2.stocks.cpall.q === 100);

const res = c.ordSettle(list, w2, p2, {CPALL:hist.concat([{d:'2026-12-22', o:54, h:56, l:53.5, v:55.5}])});
check('both orders filled, in the order placed', res.length === 2 && res[0].o === o1 && res[1].o === o2);
check('buy filled 21 Dec at 50: 5,003.10 out, 100 shares in', o1.st === 'done' && o1.fd === '2026-12-21' && o1.px === 50 && p2.stocks.cpall.q === 140);
check('sell filled 22 Dec at 55 with realised gain', o2.st === 'done' && o2.fd === '2026-12-22' && w2.tx[0].k === 'sell' && w2.tx[0].px === 55 && w2.tx[0].lim === 55);
check('cash after: 10,000 − 5,003.10 + 3,300', w2.bal === 8296.9);
check('nothing is set aside any more', fn('ordHeldCash')(list) === 0 && fn('ordHeldQty')('cpall', list) === 0);

const list3 = [], w3 = {bal:1000, tx:[]}, p3 = {stocks:{}, funds:{}, gold:{w:0, cost:0}};
const o3 = c.ordPlace({side:'buy', id:'cpall', tk:'CPALL', q:10, lim:50}, w3, p3, list3, '2026-12-18', 'd');
w3.bal = 100;   /* money spent elsewhere after the order */
const r3 = c.ordSettle(list3, w3, p3, {CPALL:hist});
check('money gone by the fill day: order cancelled, nothing bought', r3[0].why === 'cash' && o3.st === 'cancel' && !p3.stocks.cpall && w3.bal === 100);
check('cancel only works on a waiting order', c.ordCancel(o3.n, list3) === false && c.ordCancel(12345, list3) === false);

/* ---------- intraday file ---------- */
const d = load(['js/31-i18n.js', 'js/i18n-ai.js', 'js/i18n-screens.js', 'js/02-data-stocks.js', 'js/08-data-market.js', 'js/25-data.js'], {rerender(){}, toast(){}, URLSearchParams, Promise, Error});
const good = d.realIntra({date:'2026-12-18', step:5, s:{CPALL:[['10:00', 51], ['10:05', 51.25], ['bad', 1]], X:[['10:00', 1]]}});
check('intraday: good points kept, short or bad series dropped', good.date === '2026-12-18' && good.s.CPALL.length === 2 && !good.s.X);
check('intraday: bad file gives null', d.realIntra(null) === null && d.realIntra({date:'18/12', s:{}}) === null && d.realIntra({date:'2026-12-18', s:{}}) === null);
done();
