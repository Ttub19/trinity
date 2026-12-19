const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/30-scenario.js']);
check('10000 at 5% for 5y ≈ 12762.82', c.scenarioCalc(10000, 5, 5) === 12762.82);
check('0% keeps 10000', c.scenarioCalc(10000, 0, 5) === 10000);
check('negative amount is null', c.scenarioCalc(-1, 5, 5) === null);
check('NaN rate is null', c.scenarioCalc(10000, NaN, 5) === null);
check('string is null', c.scenarioCalc('10000', 5, 5) === null);
check('negative years is null', c.scenarioCalc(10000, 5, -1) === null);
check('-100% rate gives 0 not negative', c.scenarioCalc(10000, -100, 5) === 0);
const h = c.scenarioCard();
check('card has 0%, 5%, 10% rows', ['0%', '5%', '10%'].every(x => h.includes(x)));
check('card has disclaimer', h.includes('สถานการณ์จำลอง ไม่ใช่การทำนาย ผลตอบแทนจริงอาจต่างหรือขาดทุนได้'));
check('card never says คาดว่า/คาดการณ์', !/คาดว่า|คาดการณ์/.test(h));
check('card shows 12,762.82', h.includes('12,762.82'));
check('forecast question detected', c.isForecastQ('หุ้น CPALL ปีหน้าจะขึ้นไหม') && c.isForecastQ('กองนี้ผลตอบแทนปีหน้าเท่าไร') && c.isForecastQ('ช่วยทำนายราคาหน่อย'));
check('normal question not forecast', !c.isForecastQ('บริษัทนี้หาเงินจากไหน') && !c.isForecastQ('ปันผลปีที่แล้วเท่าไร') && !c.isForecastQ('ถ้าจะลงทุน 1000 บาท ซื้อได้กี่หุ้น'));
check('forecast answer refuses and points to scenario card', /ไม่มีใครรู้|ไม่ทำนาย/.test(c.forecastMsg()) && c.forecastMsg().includes('สถานการณ์จำลอง'));
['ราคาจะขึ้นอยู่กับอะไร', 'บริษัทนี้จะได้กำไรจากธุรกิจไหน', 'ผลตอบแทนย้อนหลังจะดูตรงไหน', 'ปีหน้าบริษัทได้ปันผลกี่บาท', 'what is predicted revenue'].forEach(q =>
  check('fact question not forecast: ' + q, !c.isForecastQ(q)));
['หุ้นนี้จะขึ้นไหม', 'ปีหน้าราคาจะลงไหม', 'ถือ 5 ปีจะได้กำไรไหม', 'จะได้ผลตอบแทนกี่ %', 'will CPALL go up next year?', 'predict the price'].forEach(q =>
  check('forecast question caught: ' + q, c.isForecastQ(q)));
const hist = c.scenarioHistory();
check('history box: with dividends and price only, from 2553', hist.includes('4.8%') && hist.includes('0.9%') && hist.includes('2553'));
check('history bands add up to about 100%', (H => [H.div.bands, H.price.bands])(require('vm').runInContext('SC_HISTORY', c)).every(b => Math.abs(b.reduce((a, x) => a + x, 0) - 100) <= 2));
check('history says the past does not tell the future', hist.includes('ไม่ได้บอกอนาคต'));
check('scenario card includes the history box', h.includes('scHist'));
done();
