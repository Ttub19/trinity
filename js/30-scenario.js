/* ================= scenario simulation instead of a return forecast (judges' comment 1) =================
   The app never predicts prices or returns. It shows what money would become IF a yearly rate held,
   side by side for 0% / 5% / 10%, and says plainly that the real result can differ or be a loss. */
const SC_RATES = [0, 5, 10], SC_YEARS = 5, SC_AMOUNT = 10000;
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
    return `<div class="scRow"><span>${t('sc.ifRate')} ${r}% ${t('sc.perYear')}</span><b class="num">${scMoney(v)} ${t('sc.baht')}</b></div>`;
  }).join('');
  return `<div class="card scard">
    <div class="pch"><b>${t('sc.title')}</b><span class="chip sim">${t('sc.chip')}</span></div>
    <p class="hintline" style="margin:4px 0 8px">${t('sc.how')}</p>
    ${rows}
    <p class="scWarn">${t('sc.warn')}</p>
  </div>`;
}

/* questions that ask what will happen to a price or a return are answered by rule, never by the AI */
const FORECAST_Q = /(?:จะ|น่าจะ)\s?(?:ขึ้น(?!อยู่)|ลง(?!ทุน)|ไปถึง|แตะ)|(?:จะ|น่าจะ)\s?(?:ได้กำไร|ขาดทุน)\s?(?:ไหม|มั้ย|หรือเปล่า|เท่าไร|กี่)|ปีหน้า.{0,20}(?:ขึ้น(?!อยู่)|ลง(?!ทุน)|ราคา|ผลตอบแทน)|ผลตอบแทน(?!ย้อนหลัง).{0,20}(?:ปีหน้า|อนาคต|จะได้)|(?:จะ)?ได้(?:ผลตอบแทน|กำไร)?\s?กี่\s?(?:%|เปอร์เซ็นต์)|ทำนาย|พยากรณ์|คาดการณ์|\b(?:predict|forecast)\b|will .{0,20}(?:go up|go down|rise|fall)/i;
function isForecastQ(q){ return FORECAST_Q.test(String(q || '')); }
function forecastMsg(){ return t('ai.forecast'); }
