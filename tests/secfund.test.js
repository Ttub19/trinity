const {load, check, done} = require('./_load');
let calls = 0;
const fetch = async () => {
  calls++;
  if (calls === 1) return {ok:true, json:async () => ({nav:10.5, risk:6, navPending:true})};
  throw new Error('timeout');
};
const c = load(['js/31-i18n.js', 'js/27-secfund.js'], {fetch, AbortController, AI_ENDPOINT:'https://w.example', SEC_PROJ:{f1:['M0001_2550', 'main']}, FUNDS:{}});
(async () => {
  await c.secFundLoad('f1');
  const S = require('vm').runInContext('SECF', c);
  check('first-page data kept when a follow-up call fails', S.f1 && S.f1.nav === 10.5 && !S.f1.error);
  done();
})();
