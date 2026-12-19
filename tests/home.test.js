/* Home page helpers (js/38-home.js): brand order, "show 6 more", word of the day, beginner path line. */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/38-home.js']);
const first = vm.runInContext('HM_FIRST', c), collapsed = vm.runInContext('hmCollapsed', c);

const ids = ['cpall', 'advanc', 'cbg', 'or', 'kbank', 'true', 'crc', 'mint'];
check('picked brands come first', c.hmOrder(ids, ['kbank', 'or']).slice(0, 2).join() === 'kbank,or');
check('order keeps every brand once', c.hmOrder(ids, ['kbank', 'kbank']).length === ids.length);
check('unknown picks are ignored', c.hmOrder(ids, ['nope']).join() === ids.join());
check('no picks keeps list order', c.hmOrder(ids, null).join() === ids.join());

check('6 cards shown at first', first === 6);
check('collapsed with nothing typed', collapsed('', 'all', false) === true);
check('search shows every match', collapsed('cp', 'all', false) === false);
check('category shows every brand in it', collapsed('', 'food', false) === false);
check('show more opens all', collapsed('', 'all', true) === false);

check('word of the day stays the same all day', c.hmWordIdx('2026-12-23', 10, 0) === c.hmWordIdx('2026-12-23T23:59', 10, 0));
check('next day gives the next word', c.hmWordIdx('2026-12-24', 10, 0) === (c.hmWordIdx('2026-12-23', 10, 0) + 1) % 10);
check('another word steps on', c.hmWordIdx('2026-12-23', 10, 1) === (c.hmWordIdx('2026-12-23', 10, 0) + 1) % 10);
check('word index wraps', c.hmWordIdx('2026-12-23', 10, 25) >= 0 && c.hmWordIdx('2026-12-23', 10, 25) < 10);
check('bad date does not throw', c.hmWordIdx('', 10, 0) === 0);

const p0 = c.hmPath(false, 0), p1 = c.hmPath(true, 1), p2 = c.hmPath(true, 5);
check('new user: quiz next, 0 done', p0.next === 'quiz' && p0.done === 0 && p0.pct === 0);
check('quiz passed: buy next with count', p1.next === 'buy' && p1.done === 1 && p1.n === 1);
check('quiz + 3 buys: open next, 2 done', p2.next === 'open' && p2.done === 2 && p2.n === 3 && p2.pct === 67);
check('buys without quiz still ask quiz first', c.hmPath(false, 3).next === 'quiz');
done();
