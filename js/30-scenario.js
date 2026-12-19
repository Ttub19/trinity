/* ================= scenario simulation instead of a return forecast (judges' comment 1) =================
   The app never predicts prices or returns. It shows what money would become IF a yearly rate held,
   side by side for 0% / 5% / 10%, and says plainly that the real result can differ or be a loss. */
const SC_RATES = [0, 5, 10], SC_YEARS = 5, SC_AMOUNT = 10000;
/* what really happened: every 5-year stretch of TDEX (ETF that tracks SET50) starting from 2010, monthly, Yahoo Finance.
   Share of stretches in each yearly-return band, with dividends put back in and price only. Recompute: python tools/backtest.py */
const SC_HISTORY = {from:2553, to:2569, n:145,
  div:{avg:4.8, bands:[5, 49, 41, 6]},
  price:{avg:0.9, bands:[41, 49, 6, 5]}};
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
    ${scenarioHistory()}
    <p class="scWarn">${t('sc.warn')}</p>
  </div>`;
}

function scenarioHistory(){
  const h = SC_HISTORY, labels = ['sc.bNeg', 'sc.b05', 'sc.b510', 'sc.b10'];
  const bar = b => `<div class="scBands" role="img" aria-label="${labels.map((l, i) => t(l) + ' ' + b[i] + '%').join(', ')}">${b.map((v, i) => `<span class="scB${i}" style="width:${v}%"></span>`).join('')}</div>`;
  return `<div class="scHist">
    <b class="small">${t('sc.histT', {from:h.from})}</b>
    <p class="small" style="margin:4px 0">${t('sc.histDiv', {avg:h.div.avg})}</p>${bar(h.div.bands)}
    <p class="small scLegend">${labels.map((l, i) => `<span><i class="scB${i}"></i>${t(l)} ${h.div.bands[i]}%</span>`).join('')}</p>
    <p class="small" style="margin:8px 0 4px">${t('sc.histPrice', {avg:h.price.avg, neg:h.price.bands[0]})}</p>${bar(h.price.bands)}
    <p class="small muted" style="margin:6px 0 0">${t('sc.histSrc', {n:h.n})}</p></div>`;
}

/* questions that ask what will happen to a price or a return are answered by rule, never by the AI */
const FORECAST_Q = /(?:จะ|น่าจะ)\s?(?:ขึ้น(?!อยู่)|ลง(?!ทุน)|ไปถึง|แตะ)|(?:จะ|น่าจะ)\s?(?:ได้กำไร|ขาดทุน)\s?(?:ไหม|มั้ย|หรือเปล่า|เท่าไร|กี่)|ปีหน้า.{0,20}(?:ขึ้น(?!อยู่)|ลง(?!ทุน)|ราคา|ผลตอบแทน)|ผลตอบแทน(?!ย้อนหลัง).{0,20}(?:ปีหน้า|อนาคต|จะได้)|(?:จะ)?ได้(?:ผลตอบแทน|กำไร)?\s?กี่\s?(?:%|เปอร์เซ็นต์)|ทำนาย|พยากรณ์|คาดการณ์|\b(?:predict|forecast)\b|will .{0,20}(?:go up|go down|rise|fall)/i;
function isForecastQ(q){ return FORECAST_Q.test(String(q || '')); }
function forecastMsg(){ return t('ai.forecast'); }
