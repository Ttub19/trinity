/* The investor factors a SET survey lists that the card lacked: index membership, the board, economy factors,
   and the 50-day average on the price chart. */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/i18n-screens.js', 'js/47-factors.js', 'js/29-pricechart.js'],
  {dl:s => s, isStockMock:() => true, LIVE:{th:{CPALL:{l:50}}}, SECF:{}, SEC_PROJ:{}});
const g = name => vm.runInContext(name, c);
const IN_INDEX = g('IN_INDEX'), BOARD = g('BOARD'), FX_SECTOR = g('FX_SECTOR'), I18N = g('I18N');
const CARDS = {cpall:'CPALL', advanc:'ADVANC', cbg:'CBG', or:'OR', kbank:'KBANK', true:'TRUE', crc:'CRC', mint:'MINT', m:'M', osp:'OSP', major:'MAJOR', com7:'COM7'};

/* the list above must match the real cards, so a new card cannot be forgotten here */
const realCards = [...require('fs').readFileSync(require('path').join(__dirname, '../js/02-data-stocks.js'), 'utf8').matchAll(/^    id:'(\w+)',.*?ticker:'(\w+)'/gm)].map(m => m[1] + ':' + m[2]).sort();
check('the list covers every real card', realCards.join() === Object.entries(CARDS).map(e => e.join(':')).sort().join());

/* indexes */
check('every card stock has an index entry', Object.values(CARDS).every(tk => Array.isArray(IN_INDEX[tk])));
check('a SET50 stock is also in SET100', Object.values(IN_INDEX).every(l => !l.includes('SET50') || l.includes('SET100')));
check('only known indexes', Object.values(IN_INDEX).every(l => l.every(i => g('FX_INDEXES').includes(i))));
check('chips list each index once', (c.indexChips({ticker:'KBANK'}).match(/class="chip/g) || []).length === 3);
check('no chips when in no index', c.indexChips({ticker:'MAJOR'}) === '');
check('unknown ticker gives no chips', c.indexChips({ticker:'ZZZ'}) === '');
check('every index has a meaning in both languages', g('FX_INDEXES').every(i => I18N.th['fx.idx.' + i] && I18N.en['fx.idx.' + i]));

/* board */
check('every card stock has a board', Object.keys(CARDS).every(id => BOARD[id]));
check('board counts make sense', Object.values(BOARD).every(b => b.n > 0 && b.ind > 0 && b.ind <= b.n && b.chair));
const rule = b => Object.fromEntries(c.boardChecks(b).map(x => [x.key, x.ok]));
check('1 in 3 independent passes', rule({n:9, ind:3, chair:'a', ceo:'b'}).ind === true);
check('fewer than 1 in 3 fails', rule({n:10, ind:3, chair:'a', ceo:'b'}).ind === false);
check('fewer than 3 people fails even at 1 in 3', rule({n:6, ind:2, chair:'a', ceo:'b'}).ind === false);
check('chair who is also CEO is flagged', rule(BOARD.m).split === false);
check('no CEO listed is not flagged', rule(BOARD.major).split === true);
check('no board gives no checks', c.boardChecks(undefined).length === 0);
const mj = c.boardCard({id:'major', ticker:'MAJOR'});
check('MAJOR card says SET lists no CEO', mj.includes(I18N.th['fx.ceoNone']));
check('MAJOR card says it is in no index', mj.includes(I18N.th['fx.idxNone']));
const mc = c.boardCard({id:'m', ticker:'M'});
check('M card shows the chair-CEO warning', mc.includes(I18N.th['fx.splitWarn']) && mc.includes('r-warn'));
check('board card links to the SET board page', mc.includes('/quote/M/company-profile/board-of-directors'));
check('board card shows the date', mc.includes('22 ธ.ค. 2569'));
check('unknown company says no data', c.boardCard({id:'zz', ticker:'ZZ'}).includes(I18N.th['fx.boardNone']));

/* economy */
const keys = Object.values(FX_SECTOR);
check('every sector has 3 factors in Thai and English', keys.every(k => [0, 1, 2].every(i => I18N.th[`fx.${k}.${i}`] && I18N.en[`fx.${k}.${i}`])));
const mac = c.macroCard({sector:'ธนาคาร'});
check('bank card names the policy rate', mac.includes(I18N.th['fx.bank.0']));
check('every card adds the all-stocks line and the no-forecast note', mac.includes(I18N.th['fx.all']) && mac.includes(I18N.th['fx.macroNote']));
check('unknown sector gives no card', c.macroCard({sector:'อื่น ๆ'}) === '');

/* 50-day average */
const ma = c.movingAvg([1, 2, 3, 4, 5].map((v, i) => ({d:'d' + i, v})), 2);
check('average of 2 days', JSON.stringify(ma.map(x => x.v)) === '[1.5,2.5,3.5,4.5]');
check('average starts on the nth day', ma[0].d === 'd1');
check('too few days gives no average', c.movingAvg([{d:'a', v:1}], 2).length === 0);
check('bad values are skipped', c.movingAvg([{d:'a', v:1}, {d:'b', v:NaN}, {d:'c', v:3}], 2).length === 1);
const sp = c.scaledPath([null, 1, 2, null, 3], 100, 50, 0, 4);
check('null leaves a gap', (sp.match(/M/g) || []).length === 2 && !/NaN/.test(sp));
const html = c.priceChartCard('stock', 'CPALL');
check('price chart draws the average line', html.includes('class="pcma"'));
check('price chart names the average', html.includes(I18N.th['pc.ma']));
check('price chart says it is not advice', html.includes(I18N.th['pc.maNote']));
check('price chart says above or below', html.includes(I18N.th['pc.maAbove']) || html.includes(I18N.th['pc.maBelow']));
done();
