/* English data labels, the budget counting this month's buys, and the SEC backup copy */
const {load, check, done} = require('./_load');
const vm = require('vm');

/* dl(): Thai data label -> English only in English mode */
const c = load(['js/31-i18n.js', 'js/i18n-ux.js']);
check('Thai mode keeps the Thai label', c.dl('พาณิชย์') === 'พาณิชย์');
vm.runInContext("LANG = 'en'", c);
check('English mode translates the sector', c.dl('พาณิชย์') === 'Retail');
check('English mode translates the statement year', c.dl('งบปี 2568') === 'FY2025 statements');
check('unknown text passes through', c.dl('PTT') === 'PTT' && c.dl(undefined) === undefined);
check('English note says data is Thai', /in Thai/.test(c.thaiNote()));
vm.runInContext("LANG = 'th'", c);
check('no note in Thai mode', c.thaiNote() === '');

/* monthSpent(): only this month's buys, auto-save included */
const m = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 7);
const tx = [{k:'out', d:m + '-01', a:500}, {k:'out', d:m + '-02', a:250.5}, {k:'in', d:m + '-02', a:1000}, {k:'out', d:'2020-01-05', a:999}];
const b = load(['js/09-data-funds.js', 'js/06-buy.js'], {walletState:() => ({bal:0, tx}), quizPassed:() => true});
check('month spend counts this month only', b.monthSpent() === 750.5);

/* SEC down -> saved copy with its date */
const fail = async () => { throw new Error('down'); };
const s = load(['js/31-i18n.js', 'js/i18n-ux.js', 'js/27-secfund-snap.js', 'js/27-secfund.js'], {fetch:fail, AbortController, AI_ENDPOINT:'https://w.example', SEC_PROJ:{'k-set50':['M0209_2548', 'main']}, FUNDS:{}});
(async () => {
  await s.secFundLoad('k-set50');
  const S = vm.runInContext('SECF', s);
  check('backup copy used when the Worker is down', S['k-set50'] && S['k-set50'].snap === vm.runInContext('SECF_SNAP_AT', s) && /^\d{4}-\d{2}-\d{2}$/.test(S['k-set50'].snap) && S['k-set50'].risk > 0);
  check('card says it is the saved copy', /ข้อมูลสำรอง/.test(s.secFundBody('k-set50')));
  done();
})();
