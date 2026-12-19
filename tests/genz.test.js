const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/32-genz.js'], {IPOS:{}, LIVE:{th:{}}});

/* buy by baht */
const s = c.sharesFor(1000, 50, 0.00062);
check('1,000 baht at 50 → 19 shares (fee fits)', s && s.qty === 19 && s.cost <= 1000);
check('cost includes fee', Math.abs(s.cost - 19 * 50 * 1.00062) < 0.01);
check('exact fit 1000 at 50 no fee → 20', c.sharesFor(1000, 50, 0).qty === 20);
check('too little for 1 share → qty 0', c.sharesFor(40, 50, 0.00062).qty === 0);
check('bad amount → null', c.sharesFor(0, 50, 0) === null && c.sharesFor(NaN, 50, 0) === null && c.sharesFor(-5, 50, 0) === null);
check('bad price → null', c.sharesFor(1000, 0, 0) === null);

/* lifestyle */
check('1,200 baht ≈ 20 cups', /20/.test(c.lifeText(1200)));
check('lifeText of 0 or junk is empty', c.lifeText(0) === '' && c.lifeText(NaN) === '');
check('lifeText says the price is assumed', /สมมติ/.test(c.lifeText(600)));

/* anti-FOMO */
check('2% day, flat month → no badge', c.trendInfo(2, 3) === null);
check('6% day → badge up', (c.trendInfo(6, 0) || {}).dir === 'up');
check('-12% month → badge down', (c.trendInfo(0, -12) || {}).dir === 'dn');
check('NaN inputs → null', c.trendInfo(NaN, NaN) === null);
const card = c.trendCard({ticker:'CPALL', signals:[{title:'หนี้สูง'}], strengths:['กำไรโต']}, 6, 0);
check('trend card shows both sides', card.includes('กำไรโต') && card.includes('หนี้สูง'));
check('trend card never predicts', !/จะขึ้น|จะลง|คาดว่า|คาดการณ์/.test(card));

/* time machine */
const rows = c.dcaReplay(c.TM_PATH, 1000);
check('one row per month', rows.length === c.TM_PATH.length);
check('invested grows 1,000 a month', rows[0].invested === 1000 && rows[rows.length - 1].invested === 1000 * c.TM_PATH.length);
check('value = units × price', Math.abs(rows[5].value - rows[5].units * c.TM_PATH[5]) < 1e-6);
const w = c.tmWorst(rows);
check('worst point is a loss', w.pct < 0 && w.m > 0);
check('market drop at least 30% in the path', Math.min(...c.TM_PATH) / c.TM_PATH[0] <= 0.7);
check('dcaReplay rejects junk', c.dcaReplay([], 1000).length === 0 && c.dcaReplay(c.TM_PATH, 0).length === 0);
check('tm screen labelled simulated', c.tmScreen().includes('ตลาดสมมติ'));

/* onboarding + age */
check('age defaults to unknown', c.obGet().age === '');
c.obSet({age:'18-19', brands:['cpall']});
check('age saved', c.obGet().age === '18-19' && c.obGet().brands[0] === 'cpall');
check('parent card for 18-19', c.parentCard().includes('ผู้ปกครอง'));
c.obSet({age:'20+'});
check('no parent steps for 20+', !c.parentCard().includes('หนังสือยินยอม'));
c.obSet({age:''});
check('unknown age asks to pick', c.parentCard().includes('data-age'));

/* i18n table stays consistent */
const th = c.I18N.th, en = c.I18N.en;
check('every en key has th', Object.keys(en).every(k => k in th));
check('every gz key has en', Object.keys(th).filter(k => k.startsWith('gz.')).every(k => k in en));
/* anti-FOMO thresholds follow the stock's own usual swing */
const calm = Array.from({length:260}, (_, i) => ({v:100 * (1 + (i % 2 ? 0.005 : -0.005))}));
const wild = Array.from({length:260}, (_, i) => ({v:100 * (1 + (i % 2 ? 0.04 : -0.04))}));
const tc = c.trendThresholds(calm), tw = c.trendThresholds(wild);
check('calm stock keeps the 5% / 10% floor', tc.day === 5 && tc.month === 10);
check('wild stock needs a bigger move (3x its usual daily swing)', tw.day > 20);
check('6% day on a wild stock → no card', c.trendInfo(6, 0, tw) === null);
check('6% day on a calm stock → card', (c.trendInfo(6, 0, tc) || {}).dir === 'up');
check('too little history → 5% / 10%', c.trendThresholds([{v:1}, {v:2}]).day === 5);
/* time machine: real market */
check('real path: TDEX Jan 2018 - Dec 2026, 108 months', c.TM_REAL.price.length === 108 && c.TM_REAL.adj.length === 108);
c.state.tmK = 'real';
check('real path starts at 100', c.tmPath()[0] === 100 && c.tmPath().length === 108);
check('real path ends below its 2018 start (sideways market)', c.tmPath()[107] < 100);
check('month label for real data is a date', /2561/.test(c.tmDate(1)) && /2569/.test(c.tmDate(108)));
const realRows = c.dcaReplay(c.TM_REAL.adj, 1000);
check('saving with dividends ends above what was put in', realRows[107].value > realRows[107].invested);
c.state.tmK = 'sim';
check('made-up path unchanged', c.tmPath() === c.TM_PATH);
done();
