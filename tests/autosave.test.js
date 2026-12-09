const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/i18n-autosave.js', 'js/33-autosave.js']);

/* validation */
check('needs at least 100 baht', c.asNew({kind:'fund', ref:'F1', amt:50, freq:'month', day:1}, '2026-12-09') === null);
check('rejects junk amount', c.asNew({kind:'fund', ref:'F1', amt:'abc', freq:'month', day:1}, '2026-12-09') === null);
check('month day must be 1-28', c.asNew({kind:'fund', ref:'F1', amt:500, freq:'month', day:31}, '2026-12-09') === null);
check('week day must be 0-6', c.asNew({kind:'fund', ref:'F1', amt:500, freq:'week', day:7}, '2026-12-09') === null);
check('kind must be stock or fund', c.asNew({kind:'gold', ref:'g', amt:500, freq:'week', day:1}, '2026-12-09') === null);
const m = c.asNew({kind:'stock', ref:'cpall', name:'CPALL', amt:1000, freq:'month', day:25}, '2026-12-09');
check('valid monthly plan', m && m.amt === 1000 && m.start === '2026-12-09' && m.last === null);

/* due dates */
check('nothing due before the first date', c.asDue(m, '2026-12-20').length === 0);
check('due on the 25th', c.asDue(m, '2026-12-25').join() === '2026-12-25');
check('three months later: 3 dates', c.asDue(m, '2027-02-28').join() === '2026-12-25,2027-01-25,2027-02-25');
check('after a run, only newer dates', c.asDue({...m, last:'2027-01-25'}, '2027-02-28').join() === '2027-02-25');
check('start day itself counts', c.asDue({...m, day:9}, '2026-12-09').join() === '2026-12-09');
const w = c.asNew({kind:'fund', ref:'F1', amt:100, freq:'week', day:1}, '2026-12-09'); // 2026-12-09 is a Wednesday
check('weekly: Mondays only', c.asDue(w, '2026-12-22').join() === '2026-12-14,2026-12-21');
check('paused plan has nothing due', c.asDue({...w, paused:true}, '2027-01-30').length === 0);
check('catch-up is capped at 12', c.asDue(w, '2028-12-31').length === 12);
check('bad today → nothing', c.asDue(w, 'nope').length === 0);

/* running */
c.asAdd({kind:'stock', ref:'cpall', name:'CPALL', amt:1000, freq:'month', day:25}, '2026-12-09');
let bal = 1500;
const buy = p => { if (bal < p.amt) return false; bal -= p.amt; return true; };
const s1 = c.asRunAll('2027-01-26', buy);
check('first date bought, second skipped (money short)', s1.ok === 1 && s1.skipped === 1 && bal === 500);
const p = c.asLoad().plans[0];
check('runs recorded and last moved on', p.runs.length === 2 && p.last === '2027-01-25');
check('streak 0 after a skip', c.asStreak(p) === 0);
check('total counts only real buys', c.asTotal(p) === 1000);
bal = 5000;
c.asRunAll('2027-03-26', buy);
check('streak counts saves in a row', c.asStreak(c.asLoad().plans[0]) === 2);
check('running again same day does nothing', c.asRunAll('2027-03-26', buy).ok === 0);
c.asUpdate(p.id, {paused:true});
check('pause saved', c.asLoad().plans[0].paused === true);
c.asRemove(p.id);
check('remove plan', c.asLoad().plans.length === 0);
check('next round after start', c.asNext(c.asNew({kind:'fund', ref:'F', amt:100, freq:'month', day:25}, '2026-12-09')) === '2026-12-25');
check('next weekly round after a run', c.asNext({...c.asNew({kind:'fund', ref:'F', amt:100, freq:'week', day:1}, '2026-12-09'), last:'2026-12-14'}) === '2026-12-21');
done();
