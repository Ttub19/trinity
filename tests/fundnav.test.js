/* Funds valued with the real SEC NAV (js/43-fundnav.js). Run: node tests/fundnav.test.js */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/43-fundnav.js'], {
  SECF:{live:{nav:12.5, navDate:'2026-12-18'}, broken:{error:'down'}, busy:{loading:true}},
  SECF_SNAP:{live:{nav:12, navDate:'2026-12-17'}, broken:{nav:10, navDate:'2026-12-17'}, busy:{nav:9.5, navDate:'2026-12-16T00:00:00'}, nonav:{risk:3}},
  t:(k, v) => k + JSON.stringify(v || {}), nf:(n, d) => Number(n).toFixed(d ?? 2), fmtD:d => d
});
const fu = vm.runInContext('fundUnits', c), fl = vm.runInContext('fundNavLine', c);
check('live NAV from the fund page wins', c.fundNav('live').nav === 12.5 && c.fundNav('live').date === '2026-12-18');
check('live read failed: saved copy', c.fundNav('broken').nav === 10);
check('still loading: saved copy, date trimmed', c.fundNav('busy').nav === 9.5 && c.fundNav('busy').date === '2026-12-16');
check('no NAV anywhere: null', c.fundNav('nonav') === null && c.fundNav('unknown') === null);
check('units = amount / NAV, 4 decimals', fu(1000, 38.7914) === 25.7789);
check('no NAV: no units', fu(1000, 0) === 0);
check('value = units x NAV', c.fundValue({amt:1000, u:80, ua:1000}, 12.5) === 1000 && c.fundValue({amt:1000, u:80, ua:1000}, 13) === 1040);
check('old money without units counts at the amount', c.fundValue({amt:1500, u:80, ua:1000}, 13) === 1540);
check('no NAV: amount put in', c.fundValue({amt:1000, u:80, ua:1000}, null) === 1000 && c.fundValue({amt:700}, 13) === 700);
check('empty holding: 0', c.fundValue({amt:0}, 13) === 0 && c.fundValue(null, 13) === 0);
check('buy line names NAV, date and units', fl('live', 1000).includes('"u":"80.0000"') && fl('live', 1000).includes('2026-12-18'));
check('buy line without NAV', fl('nonav', 1000).startsWith('fn.none'));
done();
