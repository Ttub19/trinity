/* ================= scenario simulation instead of a return forecast (judges' comment 1) =================
   The app never predicts prices or returns. It shows what money would become IF a yearly rate held,
   side by side for 0% / 5% / 10%, and says plainly that the real result can differ or be a loss. */
const SC_RATES = [0, 5, 10], SC_YEARS = 5, SC_AMOUNT = 10000;
const scT = (k, th) => (typeof t === 'function' && t(k)) || th;
/* yearly compounding; null when an input is not a usable number */
function scenarioCalc(amount, ratePct, years){
  const ok = x => typeof x === 'number' && Number.isFinite(x);
  if (!ok(amount) || !ok(ratePct) || !ok(years) || amount < 0 || years < 0 || ratePct < -100) return null;
  return Math.round(amount * Math.pow(1 + ratePct / 100, years) * 100) / 100;
}
const scMoney = n => Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
function scenarioCard(){
  const rows = SC_RATES.map(r => {
    const v = scenarioCalc(SC_AMOUNT, r, SC_YEARS);
    return `<div class="scRow"><span>${scT('sc.ifRate', 'ถ้าได้')} ${r}% ${scT('sc.perYear', 'ต่อปี')}</span><b class="num">${scMoney(v)} ${scT('sc.baht', 'บาท')}</b></div>`;
  }).join('');
  return `<div class="card scard">
    <div class="pch"><b>${scT('sc.title', 'สถานการณ์จำลอง: เงิน 10,000 บาท ใน 5 ปี')}</b><span class="chip sim">${scT('sc.chip', 'สมมติ')}</span></div>
    <p class="hintline" style="margin:4px 0 8px">${scT('sc.how', 'เทียบดูว่าเงินจะเป็นเท่าไรในแต่ละสมมติฐาน คิดแบบทบต้นปีละครั้ง ไม่หักค่าธรรมเนียมและภาษี')}</p>
    ${rows}
    <p class="scWarn">${scT('sc.warn', 'สถานการณ์จำลอง ไม่ใช่การทำนาย ผลตอบแทนจริงอาจต่างหรือขาดทุนได้')}</p>
  </div>`;
}

/* questions that ask what will happen to a price or a return are answered by rule, never by the AI */
const FORECAST_Q = /(?:จะ|น่าจะ)\s?(?:ขึ้น|ลง(?!ทุน)|ได้กำไร|ขาดทุน|ไปถึง|แตะ)|ปีหน้า.{0,20}(?:ขึ้น|ลง(?!ทุน)|ได้|เท่าไร|กี่)|ผลตอบแทน.{0,20}(?:จะ|ปีหน้า|อนาคต)|(?:จะ)?ได้(?:ผลตอบแทน|กำไร)?กี่\s?(?:%|เปอร์เซ็นต์)|ทำนาย|พยากรณ์|คาดการณ์|forecast|predict|will .{0,20}(?:go up|go down|rise|fall)/i;
function isForecastQ(q){ return FORECAST_Q.test(String(q || '')); }
var FORECAST_MSG = 'ไม่มีใครรู้ราคาหรือผลตอบแทนในอนาคต น้องฮูกจึงไม่ทำนาย ลองดูการ์ด "สถานการณ์จำลอง" ว่าเงินจะเป็นเท่าไรถ้าได้ 0% 5% หรือ 10% ต่อปี และดูกราฟราคาย้อนหลังในการ์ดหุ้นหรือกองทุน';
