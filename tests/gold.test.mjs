// Gold Traders Association price parser (tools/gold-gta.mjs). Run: node tests/gold.test.mjs. No network.
import {parseGta} from '../tools/gold-gta.mjs';
let fails = 0;
const check = (n, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + n); if (!ok) fails++; };
/* a made-up page with the same wording the association uses (tags and spacing vary on purpose) */
const page = (bar = ['61,050.00', '61,250.00'], orn = ['59,834.12', '62,050.00'], when = '22/12/2569 เวลา 16:05 (ครั้งที่ 7)') => `
  <html><head><script>var x = "ทองคำแท่ง 96.5% รับซื้อ 1 ขายออก 2";</script></head><body>
  <div><span>ทองคำแท่ง 96.5%</span> <b>รับซื้อ</b> <span>${bar[0]}</span> <b>ขายออก</b>&nbsp;<span>${bar[1]}</span></div>
  <div>ทองรูปพรรณ 96.5% <i>ฐานภาษี</i> ${orn[0]} <i>ขายออก</i> ${orn[1]}</div>
  <p>ราคาทองตามประกาศ สมาคมค้าทองคำ ประจำวันที่ ${when}</p>
  <p>เทียบกับประกาศก่อนหน้า <b>-50.00</b> เทียบกับวันก่อนหน้า <b>350.00</b></p></body></html>`;
const g = parseGta(page());
check('bar buy and sell', g && g.barBuy === 61050 && g.barSell === 61250);
check('jewelry tax base and sell', g && g.ornTax === 59834.12 && g.ornSell === 62050);
check('Buddhist year turned into ISO date', g && g.date === '2026-12-22' && g.time === '16:05');
check('announcement number', g && g.no === 7);
check('change vs last announcement and vs the day before', g && g.barChgLast === -50 && g.barChgDay === 350);
check('text inside <script> is ignored', g && g.barBuy !== 1);
check('one-digit day and month', parseGta(page(undefined, undefined, '5/1/2570 เวลา 9:30 (ครั้งที่ 1)'))?.date === '2027-01-05');
check('page without the price: null', parseGta('<html><body>ปิดปรับปรุง</body></html>') === null);
check('sell below buy: null', parseGta(page(['61,250.00', '61,050.00'])) === null);
check('silly number (layout read wrong): null', parseGta(page(['61.05', '61.25'])) === null);
check('empty input: null', parseGta('') === null && parseGta(undefined) === null);
console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
