/* Start-small fund list, tax-fund calculator and factsheet data (js/34-taxfund.js). Run: node tests/taxfund.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/i18n-screens.js', 'js/i18n-ux.js', 'js/09-data-funds.js', 'js/34-taxfund.js'], {IPOS:{}, LIVE:{th:{}}});
const V = name => vm.runInContext(name, c);
const FUNDS = V('FUNDS');

/* Thai personal income tax, tax year 2569 */
check('net 150,000 → no tax', c.thaiTax(150000) === 0);
check('net 300,000 → 7,500', c.thaiTax(300000) === 7500);
check('net 500,000 → 27,500', c.thaiTax(500000) === 27500);
check('net 1,000,000 → 115,000', c.thaiTax(1000000) === 115000);
check('negative or NaN net → 0', c.thaiTax(-5) === 0 && c.thaiTax(NaN) === 0);

/* salary → net: 50% expense up to 100,000, 60,000 personal, social security 5% up to 17,500/month */
check('30,000/month → net 189,500', c.salaryNet(30000) === 360000 - 100000 - 60000 - 10500);
check('15,000/month → social security on 15,000 only', c.salaryNet(15000) === Math.max(0, 180000 - 90000 - 60000 - 9000));

/* calculator */
const low = c.taxPlan(20000, 12000, 'thaiesg');
check('20,000/month pays no tax, so a tax fund saves nothing', low.noTax && low.save === 0);
const mid = c.taxPlan(50000, 60000, 'thaiesg');
check('50,000/month: ThaiESG cap is 30% of income (180,000)', mid.cap === 180000);
check('50,000/month: buying 60,000 saves 10% of it (6,000)', mid.save === 6000 && mid.rate === 0.10);
const big = c.taxPlan(200000, 600000, 'thaiesg'), bigR = c.taxPlan(200000, 600000, 'rmf');
check('ThaiESG capped at 300,000', big.cap === 300000 && big.ded === 300000);
check('RMF capped at 500,000', bigR.cap === 500000 && bigR.ded === 500000);
check('saving never more than the tax', [low, mid, big, bigR].every(p => p.save <= p.before && p.save >= 0));
const s = c.taxFreeSalary();
check('tax starts around 26,700 baht a month', s > 26000 && s < 27500 && c.thaiTax(c.salaryNet(s - 10)) === 0 && c.thaiTax(c.salaryNet(s)) > 0);

/* tax funds */
const tax = c.taxFunds();
check('6 tax funds: 3 ThaiESG then 3 RMF', tax.length === 6 && tax.slice(0, 3).every(id => FUNDS[id].tax === 'thaiesg') && tax.slice(3).every(id => FUNDS[id].tax === 'rmf'));
check('every tax fund has a 500 baht minimum, its as-of date and an SEC id', tax.every(id => FUNDS[id].min === 500 && FUNDS[id].minAsof && V('SEC_PROJ')[id]));
check('tax funds are always open (no offer window)', tax.every(id => c.fundStatus(FUNDS[id]) === null));

/* start small: buyable today, minimum ≤ 1,000, lowest risk first */
const easy = c.startFunds();
check('start-small list is not empty and all ≤ 1,000 baht', easy.length >= 6 && easy.every(id => FUNDS[id].min > 0 && FUNDS[id].min <= 1000));
check('start-small list has no closed fund', easy.every(id => { const st = c.fundStatus(FUNDS[id]); return !st || st.s === 'open'; }));
check('start-small list sorted by risk', easy.every((id, i) => !i || (FUNDS[easy[i - 1]].risk || 9) <= (FUNDS[id].risk || 9)));
check('funds page opens on start-small by default', c.state.fv === 'easy');

/* factsheet snapshot */
const fsj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/factsheet.json'), 'utf8'));
check('factsheet.json: version, source, every SEC fund', fsj.v === 1 && /SEC/.test(fsj.source) && Object.keys(V('SEC_PROJ')).every(id => fsj.funds[id]));
check('factsheet fees are percents between 0 and 5', Object.values(fsj.funds).every(f => !f.fees || !f.fees.total || (f.fees.total.actual >= 0 && f.fees.total.actual <= 5)));
check('factsheet PDF links are on SEC storage', Object.values(fsj.funds).every(f => !f.pdf || f.pdf.url.startsWith('https://secdocumentstorage.blob.core.windows.net/')));
check('tax fund risk matches SEC', tax.every(id => fsj.funds[id].risk === FUNDS[id].risk));

/* rendering */
c.FACTS = fsj;
vm.runInContext('FACTS = ' + JSON.stringify(fsj), c);
const card = c.factBody('k-gbrmf');
check('factsheet card: fee, dividend, holdings, PDF link', card.includes('0.59%') && card.includes('ไม่จ่าย') && card.includes('พันธบัตร') && card.includes('.pdf'));
check('tax note warns about the lock', c.taxNoteHTML(FUNDS['k-s50rmf']).includes('55') && c.taxNoteHTML(FUNDS['k-tnz']).includes('5 ปี') && c.taxNoteHTML(FUNDS['k-set50']) === '');
c.state.txSal = 20000;
check('calculator says plainly when there is no tax to save', c.taxOutHTML().includes('ยังไม่ต้องเสียภาษี'));
c.state.txSal = 50000; c.state.txInv = 60000; c.state.txK = 'thaiesg';
check('calculator shows the saving', c.taxOutHTML().includes('6,000'));
done();
