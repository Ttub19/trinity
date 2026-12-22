/* One-account KYC walk-through, login PIN demo and basic asset allocation (js/35-account.js). Run: node tests/account.test.js */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/i18n-screens.js', 'js/09-data-funds.js', 'js/32-genz.js', 'js/34-taxfund.js', 'js/35-account.js'], {IPOS:{}, LIVE:{th:{}, gold:{barBuy:40000}}, pageTop:(a, b) => '<h2>' + a + '</h2>' + (b || '')});
const V = name => vm.runInContext(name, c);

/* customer risk score (BPMN: high risk -> EDD + senior approval) */
const base = {job:'employee', src:'salary', inc:'15to50', ubo:'self'};
check('missing answer → no score yet', c.kycRisk({...base, ubo:''}) === null);
check('employee paid by salary → low', c.kycRisk(base) === 'low');
check('freelancer → still low (1 point)', c.kycRisk({...base, job:'freelance'}) === 'low');
check('money source "other" → medium', c.kycRisk({...base, src:'other'}) === 'medium');
check('student earning over 100,000 → medium (income does not fit)', c.kycRisk({...base, job:'student', src:'parents', inc:'gt100'}) === 'medium');
check('PEP → high', c.kycRisk({...base, job:'pep'}) === 'high');
check('someone else owns the money → high', c.kycRisk({...base, ubo:'other'}) === 'high');

/* steps follow the BPMN order */
const steps = V('KYC_STEPS');
check('7 steps: consent, identity, screening, CDD, suitability, bank, open', steps.join() === 'consent,id,screen,cdd,suit,bank,done');
c.kycReset();
check('cannot pass consent without the required box', V('kycDone')('consent') === false);
vm.runInContext("KYC.consent.req = true", c);
check('cannot pass step 1 before choosing an age band', V('kycDone')('consent') === false);
c.obSet({age:'20+'});
check('required consent and age are enough (marketing is optional)', V('kycDone')('consent') === true && V('KYC').consent.mkt === false);
c.kycLog('start'); c.kycLog('start');
check('audit trail logs each step once', V('KYC').log.length === 1);
vm.runInContext("state.kycS = 6; KYC.cdd = {job:'pep', src:'salary', inc:'15to50', ubo:'self'}", c);
check('high risk ends at "waiting for EDD and approval"', c.kycScreen().includes('EDD') && c.kycScreen().includes('ผู้บริหารอาวุโส'));
check('no ID number, photo or bank number field anywhere', !/type="text"|type="file"|accept="image|เลขบัตร.*<input/.test(c.kycScreen()));

/* under 20: a parent or guardian has to agree */
check('20 or older: no parent step', c.kycSteps().join() === steps.join());
check('20 or older: no parent entry in the audit trail, even after switching age', (() => { c.kycLog('parent'); return !c.kycScreen().includes('ผู้ปกครอง'); })());
c.obSet({age:'18-19'});
check('18-19: 8 steps, parent consent right after identity', c.kycSteps().join() === 'consent,id,parent,screen,cdd,suit,bank,done');
c.kycReset(); vm.runInContext("state.kycS = 2; KYC.id = true", c);
const par = c.kycScreen();
check('18-19: parent step is shown and Next stays off until it is done', par.includes('ขั้น 3 / 8') && par.includes('data-kycparent') && /data-kycgo="3" disabled/.test(par));
vm.runInContext("KYC.parent = true", c);
check('18-19: Next opens after the parent agrees', V('kycDone')('parent') === true && !/data-kycgo="3" disabled/.test(c.kycScreen()));
check('parent step asks for no name, ID number or file', !/<input|<textarea/.test(c.kycScreen()));
c.kycLog('parent'); vm.runInContext("state.kycS = 7; KYC.cdd = {job:'student', src:'parents', inc:'lt15', ubo:'self'}", c);
check('18-19: last step opens the account and logs the parent consent', c.kycScreen().includes('TRN-DEMO-') && c.kycScreen().includes(c.t('ac.log.parent')));
c.kycReset();
check('starting again clears the parent consent', V('kycDone')('parent') === false);
c.obSet({age:'20+'});

/* PIN rules */
check('6 digits only', c.pinWeak('12345') === 'len' && c.pinWeak('12a456') === 'len');
check('same digit refused', c.pinWeak('777777') === 'common');
check('runs refused, up and down, wrapping', c.pinWeak('345678') === 'seq' && c.pinWeak('876543') === 'seq' && c.pinWeak('890123') === 'seq');
check('repeated pairs or triples refused', c.pinWeak('474747') === 'repeat' && c.pinWeak('258258') === 'repeat');
check('a reasonable PIN passes', c.pinWeak('739182') === '');
const press = s => { let m; for (const d of s) m = c.pinPress(d, 1000); return m; };
c.pinReset();
check('weak PIN stays on "set"', press('123456') === 'set' && V('PIN').msg === 'weak.common');
check('good PIN asks to confirm', press('739182') === 'confirm');
check('mismatch starts over', press('739183') === 'set' && V('PIN').msg === 'mismatch');
press('739182'); check('set and confirmed', press('739182') === 'ready' && V('PIN').set === '739182');
vm.runInContext("PIN.mode = 'unlock'", c);
check('right PIN unlocks', press('739182') === 'ready');
vm.runInContext("PIN.mode = 'unlock'", c);
for (let i = 0; i < 4; i++) press('000001');
check('4 wrong tries: 1 left', V('PIN').tries === 4 && V('PIN').mode === 'unlock');
check('5th wrong try locks', press('000001') === 'locked');
check('keys do nothing while locked', c.pinPress('7', 2000) === 'locked' && V('PIN').entry === '');
check('unlocks for new tries after 30 seconds', c.pinPress('7', 1000 + 30001) === 'unlock');
check('PIN is never written to storage', !JSON.stringify(c.localStorage._s).includes('739182'));

/* allocation */
check('not all answered → no level', c.allocLevel({h:4, drop:4, emerg:4}) === null);
check('long horizon, buys dips, has a fund, owns stocks → level 4', c.allocLevel({h:4, drop:4, emerg:4, exp:4}) === 4);
check('needs the money within a year → level 1', c.allocLevel({h:1, drop:4, emerg:4, exp:4}) === 1);
check('no emergency fund → at most level 2', c.allocLevel({h:4, drop:4, emerg:1, exp:4}) === 2);
const ranges = V('ALLOC');
check('every level adds up to about 100% at the middle of its ranges', [1, 2, 3, 4].every(l => { const t = c.allocTarget(l); return Math.abs(t.stock + t.bond + t.gold - 100) < 0.01; }));
check('more risk → more stocks', [1, 2, 3].every(l => ranges[l + 1].stock[0] > ranges[l].stock[0]));
vm.runInContext("port = () => ({stocks:{}, funds:{'k-gbrmf':{amt:1000}, 'k-set50':{amt:3000}}, gold:{w:0, cost:0}})", c);
const now = c.allocNow();
check('bond funds count as bonds, stock funds as stocks', Math.round(now.bond) === 25 && Math.round(now.stock) === 75);
const html = c.allocResultHTML(1);
check('level 1 result says stocks are above the sample', html.includes('มากกว่าตัวอย่าง'));
check('result reminds about the emergency fund and is not advice', html.includes('เงินสำรองฉุกเฉิน') && c.allocScreen().includes('ไม่ใช่คำแนะนำ'));
done();
