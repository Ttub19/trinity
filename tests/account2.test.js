/* "บัญชีของฉัน" helpers (js/39-account.js): last-visit text in Thai time, path to a real account. */
const {load, check, done} = require('./_load');
const c = load(['js/39-account.js'], {
  t:(k, v) => k + (v ? ':' + Object.values(v).join('|') : ''),
  fmtD:iso => 'D' + iso
});
const at = s => Date.parse(s);   /* UTC */
const now = at('2026-12-23T03:00:00Z');   /* 10:00 in Thailand */
check('no previous visit gives no line', c.acctSeenText(0, now) === '');
check('future time gives no line', c.acctSeenText(now + 1000, now) === '');
check('same Thai day says today with Thai time', c.acctSeenText(at('2026-12-23T01:15:00Z'), now) === 'ac2.seenToday:08:15');
check('Thai day boundary: 23:30 UTC is the next Thai day', c.acctSeenText(at('2026-12-22T23:30:00Z'), now) === 'ac2.seenToday:06:30');
check('yesterday in Thai time', c.acctSeenText(at('2026-12-22T10:00:00Z'), now) === 'ac2.seenYday:17:00');
check('older shows the date', c.acctSeenText(at('2026-12-19T11:00:00Z'), now) === 'ac2.seenOn:D2026-12-19|18:00');

const a = c.acctPath(false, 0), b = c.acctPath(true, 2), d = c.acctPath(true, 9);
check('new user: quiz is current', a.cur === 0 && a.done === 0);
check('quiz done, 2 buys: buys current with count', b.cur === 1 && b.done === 1 && b.steps[1].n === 2);
check('quiz + 3 buys: KYC demo is next', d.cur === 2 && d.done === 2 && d.steps[1].n === 3);
check('KYC is never marked done (demo only)', d.steps[2].ok === false);
check('path has 3 steps', a.steps.map(s => s.k).join() === 'quiz,buy,kyc');
check('documents are repo markdown files', c.ACCT_DOCS ? true : require('vm').runInContext('ACCT_DOCS', c).every(([, f]) => require('fs').existsSync(require('path').join(__dirname, '..', 'docs', f))));
done();
