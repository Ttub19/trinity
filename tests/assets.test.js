/* Assets page data: holdings, totals, sort, "what next" and hidden amounts (js/36-assets.js). Run: node tests/assets.test.js */
const vm = require('vm');
const {load, check, done} = require('./_load');

function setup({stocks = {}, funds = {}, gold = {w:0, cost:0}, bal = 2000, th = {}, journal = [], lv = null, month = '2026-12-19', hidden = false} = {}){
  const store = {};
  if (hidden) store['trinity.hide.v1'] = true;
  return load(['js/36-assets.js'], {
    IPOS:{cpall:{ticker:'CPALL', brand:'7-Eleven · ร้านสะดวกซื้อ', simPrice:51.75}, aot:{ticker:'AOT', brand:'สนามบิน', simPrice:60}},
    FUNDS:{'k-set50':{code:'K-SET50', risk:6}, 'k-tnz':{code:'K-TNZ-ThaiESG', risk:6, tax:'thaiesg'}},
    LIVE:{th, gold:{barBuy:42080}},
    port:() => ({stocks, funds, gold}),
    walletState:() => ({bal, tx:[]}),
    pxOf:id => (th[({cpall:'CPALL', aot:'AOT'})[id]] || {}).l || ({cpall:51.75, aot:60})[id],
    journal:() => journal,
    LS:{get:(k, d) => k in store ? store[k] : d, set:(k, v) => { store[k] = v; }},
    ALLOC_A:{}, allocLevel:() => lv, allocTarget:() => ({stock:35, bond:57, gold:8}),
    allocNow:() => { const s = Object.entries(stocks).reduce((a, [id, h]) => a + h.q * 50.9, 0) + Object.values(funds).reduce((a, h) => a + h.amt, 0), g = gold.w * 42080, tot = s + g; return {stock:tot ? s / tot * 100 : 0, bond:0, gold:tot ? g / tot * 100 : 0, tot}; },
    todayISO:() => month, addDays:(iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)
  });
}
const close = (a, b, e = 0.01) => Math.abs(a - b) < e;

/* the example from the design: CPALL, K-SET50, a little gold, cash */
let c = setup({stocks:{cpall:{q:20, cost:1010}}, funds:{'k-set50':{amt:500}}, gold:{w:0.005, cost:200}, bal:290,
  th:{CPALL:{l:50.9, c:0.2, p:0.39}}, journal:[{t:'stock', id:'cpall', why:'แวะเซเว่นทุกวัน'}]});
let rows = c.asHoldings(), T = c.asTotals(rows);
check('4 rows: stock, fund, gold, cash', rows.map(r => r.k).join() === 'stock,fund,gold,cash');
check('total 2018.40', close(T.v, 2018.4));
check('stock is about 50.4% of the portfolio', close(T.mix.stock, 50.44, 0.05));
check('mix adds up to 100', close(T.mix.cash + T.mix.stock + T.mix.fund + T.mix.gold, 100));
check('stock row named by brand, ticker as sub', rows[0].name === '7-Eleven' && rows[0].tk === 'CPALL');
check('stock row carries the reason from the journal', rows[0].why === 'แวะเซเว่นทุกวัน');
check('fund row: code and risk, no cost', rows[1].name === 'K-SET50' && rows[1].risk === 6 && rows[1].c === null);
check('P/L counts stock and gold only: +18.40', close(T.pl, 18.4) && close(T.plPct, 18.4 / 1210 * 100));
check('day change from stocks only: 20 × 0.20 = 4', close(T.day, 4) && close(T.dayPct, 4 / (1018 - 4) * 100));

/* nothing bought yet */
c = setup();
rows = c.asHoldings(); T = c.asTotals(rows);
check('cash only: one row', rows.length === 1 && rows[0].k === 'cash');
check('cash only: 100% cash, no P/L, no day change', T.mix.cash === 100 && T.pl === null && T.day === null);

/* a stock with no closing price (mock mode) */
c = setup({stocks:{cpall:{q:10, cost:500}, aot:{q:5, cost:300}}, th:{CPALL:{l:50.9, c:-0.1, p:-0.2}}});
rows = c.asHoldings(); T = c.asTotals(rows);
check('unpriced stock has no day change', rows.find(r => r.id === 'aot').day === null);
check('day change uses priced stocks only', close(T.day, -1));
check('unpriced stock valued at its sim price', close(rows.find(r => r.id === 'aot').v, 300));
check('stock with no reason: why is empty', rows.find(r => r.id === 'aot').why === '');

/* P/L that rounds to zero shows a dash */
c = setup({stocks:{cpall:{q:20, cost:1018}}, th:{CPALL:{l:50.9, c:0, p:0}}});
check('no gain or loss yet → pl is null', c.asTotals(c.asHoldings()).pl === null);

/* sort */
c = setup({stocks:{cpall:{q:20, cost:1100}, aot:{q:5, cost:250}}, gold:{w:0.005, cost:200}, bal:100, th:{CPALL:{l:50.9, c:0, p:0}}});
const byPl = c.asSort(c.asHoldings(), 'pl').map(r => r.id);
check('sort by P/L: biggest gain first, cash last', byPl[0] === 'aot' && byPl[byPl.length - 1] === 'cash');
const byV = c.asSort(c.asHoldings(), 'value').map(r => r.id);
check('sort by value: biggest first, cash last', byV[0] === 'cpall' && byV[byV.length - 1] === 'cash');

/* what next */
c = setup({stocks:{cpall:{q:20, cost:1010}}, lv:2});
check('off plan by more than 10 points → plan', c.nextStep().key === 'plan');
c = setup({stocks:{cpall:{q:20, cost:1010}}});
check('December, no tax fund, no quiz → tax', c.nextStep().key === 'tax');
c = setup({funds:{'k-tnz':{amt:500}}});
check('tax fund held, no quiz → quiz', c.nextStep().key === 'quiz');
c = setup({month:'2026-06-01', lv:2, stocks:{cpall:{q:7, cost:350}}, funds:{'k-set50':{amt:0}}, gold:{w:0.012, cost:500},
  journal:[{d:'2026-04-01', ans:null, t:'stock', id:'cpall', why:'x'}]});
check('on plan, not December → journal due', c.nextStep().key === 'due');

/* hidden amounts */
c = setup({hidden:true});
check('eye on → amounts hidden', vm.runInContext('asMoney', c)(1234.5) === '••••' && vm.runInContext('asHidden', c)() === true);
c = setup();
check('eye off → amounts shown', vm.runInContext('asMoney', c)(1234.5) === '1,234.50');
c.asToggleHide();
check('toggle hides', vm.runInContext('asHidden', c)() === true);

done();
