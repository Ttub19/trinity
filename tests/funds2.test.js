/* Funds page helpers (js/41-funds.js): tax days left, plain holdings, fee, sort, brand funds. */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/41-funds.js']);
const fn = n => vm.runInContext(n, c);

check('19 Dec: 13 days counting today', c.fdDaysLeft('2026-12-19') === 13);
check('pitch day 23 Dec: 9 days', c.fdDaysLeft('2026-12-23') === 9);
check('31 Dec: last day', c.fdDaysLeft('2026-12-31') === 1);
check('1 Jan: whole year', c.fdDaysLeft('2027-01-01') === 365);
check('bad date gives 0', c.fdDaysLeft('') === 0);

check('equity fund holds stocks, capped at 100', JSON.stringify(c.fdHolds({alloc:{items:[['ตราสารทุน', 100.24], ['เงินฝาก', 1.34], ['อื่นๆ', -1.57]]}})) === '{"k":"stock","label":"ตราสารทุน","pct":100}');
check('bond fund', c.fdHolds({alloc:{items:[['เงินฝาก', 12], ['ตราสารหนี้ภาครัฐ', 80]]}}).k === 'bond');
check('feeder fund', c.fdHolds({alloc:{items:[['หน่วยลงทุนของกองทุนต่างประเทศ', 97]]}}).k === 'fund');
check('no factsheet gives null', c.fdHolds(null) === null && c.fdHolds({alloc:{items:[]}}) === null);

check('fee is the actual total', fn('fdFee')({fees:{total:{max:1.64, actual:0.64}}}) === 0.64);
check('no fee data gives null', fn('fdFee')({fees:{total:null}}) === null && fn('fdFee')(null) === null);
check('1-year return from NAV', fn('fdRet')({ret1yNav:22.59}) === 22.59 && fn('fdRet')({}) === null);

const info = {a:{risk:6, ret:20, fee:0.6}, b:{risk:3, ret:null, fee:0.3}, c:{risk:null, ret:5, fee:null}, d:{risk:5, ret:25, fee:1.2}};
check('risk low first, unknown last', c.fdSort(['a', 'b', 'c', 'd'], 'risk', info).join() === 'b,d,a,c');
check('return high first, unknown last', c.fdSort(['a', 'b', 'c', 'd'], 'ret', info).join() === 'd,a,c,b');
check('fee low first, unknown last', c.fdSort(['a', 'b', 'c', 'd'], 'fee', info).join() === 'b,a,d,c');
check('sort does not change the input', (() => { const x = ['a', 'b']; c.fdSort(x, 'risk', info); return x.join() === 'a,b'; })());

const funds = {s50:{index:'SET50', risk:6}, hd:{index:'SETHD', risk:6}, bond:{risk:3}, esg:{index:'SET50', risk:5}};
const ix = {SET50:{stocks:['cpall', 'advanc', 'kbank']}, SETHD:{stocks:['kbank']}};
const bf = c.fdBrandFunds(funds, ix, ['cpall', 'advanc']);
check('only funds with an index', bf.every(x => x.id !== 'bond'));
check('most of your brands first, then lower risk', bf.map(x => x.id).join() === 'esg,s50,hd');
check('hits list your brands', bf[0].hits.join() === 'cpall,advanc');
check('old kind names still open a goal', fn('fdGoalOf')('general') === 'all' && fn('fdGoalOf')('tax') === 'tax' && fn('fdGoalOf')('ipo') === 'brand');
done();
