/* ================= start small, tax-saving funds, factsheet facts =================
   Judges' feedback: suggest funds you can start with 500-1,000 baht by default, add tax funds (ThaiESG / RMF),
   and pull factsheet data.
   1. "Start with 500": funds you can buy any working day whose minimum first purchase (from the SEC factsheet) is 1,000 or less.
   2. Tax calculator: estimates a tax year's personal income tax from a monthly salary, then how much a ThaiESG or RMF
      purchase would save. Rules per tax year in TAX_YEARS; the year follows today's date (Bangkok), and the user
      can switch to see the other year. A purchase counts for the tax year it is made in. Checked 21 Dec 2569:
      - ThaiESG bought 1 Jan 2567 to 31 Dec 2569: up to 30% of income and 300,000 baht; hold 5 years.
        Bought 1 Jan 2570 to 2575: up to 30% and 100,000 baht; hold 8 years (Royal Gazette 28 Mar 2568, SEC Q&A).
        No need to buy every year.
      - RMF: up to 30% of income and 500,000 baht together with other retirement savings (provident fund, GPF, pension insurance);
        hold 5 years and until age 55; buy at least every other year.
      - Salary assumptions: expense deduction 50% up to 100,000; personal allowance 60,000;
        social security 5% of pay up to 17,500 a month (875 baht, from 1 Jan 2569).
      It is an estimate for one salary and no other income or deductions, shown as such.
   3. Factsheet card: fees, asset mix, dividend policy and the SEC factsheet PDF, from data/factsheet.json
      (made by tools/factsheet.mjs). */

const TAX_BRACKETS = [[150000, 0], [300000, 0.05], [500000, 0.10], [750000, 0.15], [1000000, 0.20], [2000000, 0.25], [5000000, 0.30], [Infinity, 0.35]];
/* rules per tax year (Buddhist era); sso = social security pay ceiling a month (17,500 for 2569-2571) */
const TAX_YEARS = {
  2569:{thaiesg:{pct:0.30, cap:300000, years:5}, rmf:{pct:0.30, cap:500000, years:5, age:55}, sso:17500},
  2570:{thaiesg:{pct:0.30, cap:100000, years:8}, rmf:{pct:0.30, cap:500000, years:5, age:55}, sso:17500}
};
const TAX_YEAR_LIST = Object.keys(TAX_YEARS).map(Number).sort();
const SSO_RATE = 0.05;
/* today in Bangkok as YYYY-MM-DD (AD). ?date=YYYY-MM-DD in the address bar pretends another day, to show how the
   rules and the countdown change (demo and tests). */
function taxToday(){
  const m = typeof location !== 'undefined' && /[?&]date=(\d{4}-\d\d-\d\d)(?:&|$)/.exec(location.search || '');
  const d = m && new Date(m[1] + 'T00:00:00Z');
  if (d && !isNaN(d) && d.toISOString().slice(0, 10) === m[1]) return m[1];
  return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
}
/* the tax year a purchase made today counts for, and the rules used for a year (nearest known year if not listed) */
function taxYearNow(){ return +taxToday().slice(0, 4) + 543; }
function taxYearKnown(y){ return TAX_YEAR_LIST.includes(+y); }
function taxRules(y){
  const n = +y || taxYearNow(), k = TAX_YEAR_LIST.includes(n) ? n : n > TAX_YEAR_LIST[TAX_YEAR_LIST.length - 1] ? TAX_YEAR_LIST[TAX_YEAR_LIST.length - 1] : TAX_YEAR_LIST[0];
  return {...TAX_YEARS[k], y:k};
}
const taxYearSel = () => TAX_YEAR_LIST.includes(+state.txY) ? +state.txY : taxRules(taxYearNow()).y;

function thaiTax(net){
  if (!(net > 0)) return 0;
  let tax = 0, lo = 0;
  for (const [hi, r] of TAX_BRACKETS){ if (net <= lo) break; tax += (Math.min(net, hi) - lo) * r; lo = hi; }
  return Math.round(tax);
}
function marginalRate(net){ for (const [hi, r] of TAX_BRACKETS) if (net <= hi) return r; return 0.35; }
function salaryNet(monthly, ty){
  if (!(monthly > 0)) return 0;
  const year = monthly * 12, expense = Math.min(year * 0.5, 100000), sso = Math.min(monthly, taxRules(ty).sso) * SSO_RATE * 12;
  return Math.max(0, Math.round(year - expense - 60000 - sso));
}
/* tax saved by buying `invest` baht of a ThaiESG or RMF fund in tax year ty (default: the year a purchase today counts for) */
function taxPlan(monthly, invest, kind, ty){
  const R = taxRules(ty), rule = R[kind] || R.thaiesg, income = (monthly > 0 ? monthly : 0) * 12, net = salaryNet(monthly, R.y);
  const cap = Math.round(Math.min(income * rule.pct, rule.cap)), ded = Math.max(0, Math.min(invest > 0 ? invest : 0, cap));
  const before = thaiTax(net), after = thaiTax(net - ded);
  return {income, net, cap, ded, before, after, save:before - after, rate:marginalRate(net), noTax:before === 0, y:R.y, years:rule.years};
}
/* monthly salary at which tax starts (net income above 150,000), for the hint */
function taxFreeSalary(ty){ let s = 10000; while (thaiTax(salaryNet(s, ty)) === 0 && s < 100000) s += 10; return s; }

/* ---------- countdown: last day to buy for this tax year ----------
   31 Dec is a bank holiday, so the last working day is 30 Dec or the Friday before. Each fund house closes orders
   at its own time that day. Shown from 1 Nov; after the last day it says a purchase now counts for next year. */
function taxLastBuyDay(ad){
  const d = new Date(Date.UTC(ad, 11, 30));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
function taxWorkDays(from, to){
  let n = 0; const d = new Date(from + 'T00:00:00Z'), end = new Date(to + 'T00:00:00Z');
  for (; d <= end; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) n++;
  return n;
}
function taxDeadline(today){
  const day = today || taxToday(), ad = +day.slice(0, 4), m = +day.slice(5, 7), y = ad + 543;
  if (m < 11) return null;
  const last = taxLastBuyDay(ad), cur = taxRules(y), next = taxYearKnown(y + 1) ? taxRules(y + 1) : null;
  const esgDown = next && cur.y === y && (next.thaiesg.cap < cur.thaiesg.cap || next.thaiesg.years > cur.thaiesg.years);
  if (day > last) return {over:true, y, next:y + 1};
  return {over:false, y, last, days:taxWorkDays(day, last), next:esgDown ? next : null};
}
const TX_MONTHS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const TX_MONTHS_EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const thShort = iso => { const [y, m, d] = iso.split('-').map(Number);
  return typeof LANG !== 'undefined' && LANG === 'en' ? `${d} ${TX_MONTHS_EN[m - 1]} ${y}` : `${d} ${TX_MONTHS[m - 1]} ${String((y + 543) % 100).padStart(2, '0')}`; };
function taxDeadlineHTML(d){
  const x = d === undefined ? taxDeadline() : d; if (!x) return '';
  if (x.over) return `<div class="card txdue over"><b>${t('tf.dueOverT', {y:x.y})}</b><p class="small">${t('tf.dueOver', {y:x.next})}</p></div>`;
  return `<div class="card txdue"><b>${t(x.days <= 1 ? 'tf.dueLastT' : 'tf.dueT', {n:x.days, y:x.y})}</b>
    <p class="small">${t('tf.due', {d:thShort(x.last), y:x.y})}${x.next ? ' ' + t('tf.dueNext', {y:x.next.y, cap:fmtB(x.next.thaiesg.cap), n:x.next.thaiesg.years}) : ''}</p></div>`;
}
/* home: a short line in December only, before the last day; opens the tax funds */
function taxDeadlineHomeHTML(){
  const x = taxDeadline(); if (!x || x.over || +taxToday().slice(5, 7) !== 12) return '';
  return `<button type="button" class="card txdue txhome" data-gofunds="tax"><b>${t(x.days <= 1 ? 'tf.dueLastT' : 'tf.dueT', {n:x.days, y:x.y})}</b><small>${t('tf.dueHome')}</small></button>`;
}

/* ---------- start small ---------- */
const START_MAX = 1000;
function startFunds(){
  return Object.keys(FUNDS).filter(id => {
    const f = FUNDS[id], st = fundStatus(f);
    return f.min > 0 && f.min <= START_MAX && (!st || st.s === 'open');
  }).sort((a, b) => (FUNDS[a].risk || 9) - (FUNDS[b].risk || 9) || FUNDS[a].code.localeCompare(FUNDS[b].code));
}
function taxFunds(){
  const order = {thaiesg:0, rmf:1};
  return Object.keys(FUNDS).filter(id => FUNDS[id].type === 'tax')
    .sort((a, b) => order[FUNDS[a].tax] - order[FUNDS[b].tax] || (FUNDS[a].risk || 9) - (FUNDS[b].risk || 9));
}
function startIntroHTML(){
  return `<div class="card startcard"><b>${t('tf.startT')}</b><p class="small" style="margin:4px 0 0">${t('tf.startD', {n:START_MAX.toLocaleString('en-US')})}</p></div>`;
}

/* ---------- tax calculator ---------- */
const fmtB = n => Math.round(n).toLocaleString('en-US');
function taxOutHTML(){
  const sal = state.txSal ?? 30000, inv = state.txInv ?? 12000, kind = state.txK === 'rmf' ? 'rmf' : 'thaiesg', ty = taxYearSel();
  const p = taxPlan(sal, inv, kind, ty), name = kind === 'rmf' ? 'RMF' : 'ThaiESG';
  if (!(sal > 0)) return `<p class="small muted">${t('tf.enterSal')}</p>`;
  if (p.noTax) return `<div class="txres none"><b>${t('tf.noTaxT')}</b><p class="small">${t('tf.noTaxD', {net:fmtB(p.net), s:fmtB(taxFreeSalary(ty))})}</p></div>`;
  const pct = p.ded > 0 ? Math.round(p.save / inv * 1000) / 10 : 0;
  return `<div class="txres">
    <div class="metric"><span>${t('tf.taxNow')}</span><b class="num">${fmtB(p.before)} ${t('tf.baht')}</b></div>
    <div class="metric"><span>${t('tf.canDeduct', {k:name})}</span><b class="num">${fmtB(p.cap)} ${t('tf.baht')}</b></div>
    <div class="metric"><span>${t('tf.save', {k:name, n:fmtB(inv)})}</span><b class="num pos">${fmtB(p.save)} ${t('tf.baht')}</b></div>
    <p class="small" style="margin:6px 0 0">${inv > p.cap ? t('tf.overCap', {n:fmtB(p.cap)}) + ' ' : ''}${t('tf.rateLine', {r:Math.round(p.rate * 100), p:pct})}</p></div>`;
}
function taxRulesHTML(kind){
  const ty = taxYearSel(), r = taxRules(ty)[kind === 'rmf' ? 'rmf' : 'thaiesg'], now = taxRules(taxYearNow()).y;
  const head = `<p class="small" style="margin:10px 0 2px"><b>${t('tf.rulesT', {k:kind === 'rmf' ? 'RMF' : 'ThaiESG', y:ty})}</b>${ty !== now ? ` <span class="chip c-info">${t(ty > now ? 'tf.yrNext' : 'tf.yrPast')}</span>` : ''}</p>`;
  return head + `<ul class="small txrules">${t(kind === 'rmf' ? 'tf.rulesRmf' : 'tf.rulesEsg', {p:Math.round(r.pct * 100), cap:fmtB(r.cap), n:r.years}).split('|').map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="small muted" style="margin:4px 0 0">${t(ty >= 2570 ? 'tf.src70' : 'tf.src69')}</p>`;
}
function taxCalcCard(){
  const kind = state.txK === 'rmf' ? 'rmf' : 'thaiesg', ty = taxYearSel();
  return `${taxDeadlineHTML()}<div class="card taxcalc" id="taxcalc">
    <h3 style="margin:0 0 4px">${t('tf.calcT')}</h3>
    <p class="small muted" style="margin:0 0 10px">${t('tf.calcD')}</p>
    <div class="quick" role="group" aria-label="${t('tf.yearAria')}">${TAX_YEAR_LIST.map(y => `<button type="button" data-txy="${y}" aria-pressed="${y === ty}">${t('tf.yearBtn', {y})}</button>`).join('')}</div>
    <div class="quick" role="group" aria-label="${t('tf.kindAria')}">${['thaiesg', 'rmf'].map(k => `<button type="button" data-txk="${k}" aria-pressed="${k === kind}">${k === 'rmf' ? 'RMF' : 'ThaiESG'}</button>`).join('')}</div>
    <label class="txin"><span>${t('tf.salary')}</span><span class="amtinput"><span>฿</span><input id="txsal" type="number" inputmode="numeric" min="0" step="500" value="${state.txSal ?? 30000}"></span></label>
    <label class="txin"><span>${t('tf.invest')}</span><span class="amtinput"><span>฿</span><input id="txinv" type="number" inputmode="numeric" min="0" step="500" value="${state.txInv ?? 12000}"></span></label>
    <div id="txout" aria-live="polite">${taxOutHTML()}</div>
    <div id="txrules">${taxRulesHTML(kind)}</div>
    <p class="disclaimer" id="txassume" style="padding:0;margin:8px 0 0">${t('tf.assume', {y:ty, sso:fmtB(taxRules(ty).sso)})}</p></div>`;
}

/* ---------- factsheet card (data/factsheet.json) ---------- */
var FACTS = null, FACTS_LOADING = null;
function factsLoad(){
  if (FACTS || FACTS_LOADING || typeof fetch === 'undefined') return FACTS_LOADING;
  FACTS_LOADING = fetch('data/factsheet.json').then(r => r.ok ? r.json() : null).then(j => {
    FACTS = j && j.v === 1 && j.funds ? j : {funds:{}};
    const box = document.getElementById('factcard'); if (box && box.dataset.fact) box.innerHTML = factBody(box.dataset.fact);
  }).catch(() => { FACTS = {funds:{}}; });
  return FACTS_LOADING;
}
const thDate = iso => typeof secfDate === 'function' ? secfDate(iso) : iso;
function factBody(id){
  const f = FUNDS[id], d = FACTS && FACTS.funds[id];
  const head = `<div class="sfh"><b>${t('tf.factT')}</b><span class="chip c-info">${t('sf.real')}</span></div>`;
  const minLine = f.min ? `<div><span>${t('tf.minFirst')}</span><b class="num">${fmtB(f.min)} <small>${t('tf.baht')}</small></b>${f.minAsof ? `<small>${t('tf.fromFs', {d:f.minAsof})}</small>` : ''}</div>`
    : `<div><span>${t('tf.minFirst')}</span><b><small>${t(f.kind === 'ETF' ? 'tf.minEtf' : 'tf.minSee')}</small></b></div>`;
  if (!FACTS) return head + `<div class="sfgrid">${minLine}</div><p class="sfnote">${t('sf.loading')}</p>`;
  if (!d) return head + `<div class="sfgrid">${minLine}</div>`;
  const cells = [minLine];
  const fee = d.fees && d.fees.total && d.fees.total.actual;
  if (fee > 0) cells.push(`<div><span>${t('tf.feeTotal')}</span><b class="num">${fee}% <small>${t('tf.perYear')}</small></b><small>${t('tf.feeOn', {n:fmtB(fee * 100)})}</small></div>`);
  const fr = d.fees && d.fees.front, bk = d.fees && d.fees.back;
  if (fr || bk) cells.push(`<div><span>${t('tf.feeBuySell')}</span><b class="num">${fr && fr.actual > 0 ? fr.actual + '%' : t('tf.none')} / ${bk && bk.actual > 0 ? bk.actual + '%' : t('tf.none')}</b><small>${t('tf.feeBuySellSub')}</small></div>`);
  if (d.dividend) cells.push(`<div><span>${t('tf.div')}</span><b>${t(d.dividend === 'Y' ? 'tf.divY' : 'tf.divN')}</b></div>`);
  const items = d.alloc && d.alloc.items ? d.alloc.items.filter(([, v]) => v > 0.5) : [];
  const mix = items.length ? `<p class="small" style="margin:10px 0 4px"><b>${t('tf.mix')}</b>${d.alloc.asof ? ' · ' + t('sf.asOf', {d:thDate(d.alloc.asof)}) : ''}</p>
    <div class="scBands" role="img" aria-label="${items.map(([n, v]) => n + ' ' + v + '%').join(', ')}">${items.map(([, v], i) => `<span class="mx${i % 4}" style="width:${v}%"></span>`).join('')}</div>
    <p class="small scLegend">${items.map(([n, v], i) => `<span><i class="mx${i % 4}"></i>${esc(n)} ${Math.round(v * 10) / 10}%</span>`).join('')}</p>` : '';
  const pdf = d.pdf && d.pdf.url ? `<p class="sfnote"><a href="${esc(d.pdf.url)}" target="_blank" rel="noopener">${t('tf.pdf', {d:thDate(d.pdf.asof)})}</a></p>` : '';
  return head + `<div class="sfgrid">${cells.join('')}</div>` + mix + pdf + `<p class="sfnote">${t('tf.factSrc', {d:thDate((FACTS.fetchedAt || '').slice(0, 10))})}</p>`;
}
function factCard(f){
  if (!f || f.type === 'term' || f.type === 'ipo' && !f.min) return '';
  factsLoad();
  return `<div class="card secfund factcard" id="factcard" data-fact="${f.id}">${factBody(f.id)}</div>`;
}
/* fund page: the holding rule for a purchase made today (the rules of the year it counts for) */
function taxNoteHTML(f){
  if (!f || f.type !== 'tax') return '';
  const n = taxRules(taxYearNow())[f.tax === 'rmf' ? 'rmf' : 'thaiesg'].years;
  return `<div class="card warnbox small"><b>${t(f.tax === 'rmf' ? 'tf.lockRmfT' : 'tf.lockEsgT', {n})}</b><p style="margin:4px 0 0">${t(f.tax === 'rmf' ? 'tf.lockRmf' : 'tf.lockEsg', {n})}</p></div>`;
}

var TF_TH = {
  'fd.kind.easy':'เริ่ม 500 บาท', 'fd.kind.tax':'ลดหย่อนภาษี', 'fd.kvTax':'ลดหย่อนภาษี',
  'fd.head.easy':'เริ่มได้ด้วยเงินไม่เกิน 1,000 บาท', 'fd.head.tax':'กองทุนลดหย่อนภาษี ThaiESG และ RMF',
  'fd.intro.easy':'กองที่ซื้อได้ทุกวันทำการ และขั้นต่ำครั้งแรกไม่เกิน 1,000 บาท ตาม Factsheet ของ ก.ล.ต. เรียงจากความเสี่ยงต่ำไปสูง',
  'fd.intro.tax':'ซื้อได้ทุกวันทำการ ขั้นต่ำ 500 บาท ใช้ลดหย่อนภาษีได้ แต่ต้องถือตามเงื่อนไข ลองคิดก่อนว่าคุณเสียภาษีอยู่หรือเปล่า',
  'tf.startT':'เริ่มลงทุนกองทุนด้วยเงิน 500 บาท',
  'tf.startD':'Trinity 2.0 แนะนำเริ่มทีละ 500–1,000 บาท ทุกกองในหน้านี้ขั้นต่ำครั้งแรกไม่เกิน {n} บาท ตรวจจาก Factsheet ของ ก.ล.ต. ไม่ใช่คำแนะนำให้ซื้อกองใดกองหนึ่ง',
  'tf.calcT':'ลดหย่อนภาษีได้จริงไหม ลองคิดดู', 'tf.calcD':'ใส่เงินเดือนและเงินที่จะซื้อกองลดหย่อนทั้งปี แอปคิดภาษีโดยประมาณให้',
  'tf.kindAria':'ประเภทกองลดหย่อน', 'tf.salary':'เงินเดือน (บาทต่อเดือน)', 'tf.invest':'ซื้อกองลดหย่อน (บาทต่อปี)',
  'tf.enterSal':'ใส่เงินเดือนก่อน', 'tf.baht':'บาท', 'tf.taxNow':'ภาษีที่ต้องจ่ายทั้งปี (ประมาณ)',
  'tf.canDeduct':'ซื้อ {k} ลดหย่อนได้สูงสุด', 'tf.save':'ซื้อ {k} {n} บาท ประหยัดภาษีราว',
  'tf.overCap':'ส่วนที่เกิน {n} บาทไม่ได้ลดหย่อนเพิ่ม',
  'tf.rateLine':'ฐานภาษีสูงสุดของคุณคือ {r}% ทุก 100 บาทที่ลดหย่อนได้ ประหยัดภาษี {r} บาท (คิดเป็น {p}% ของเงินที่ซื้อ)',
  'tf.noTaxT':'เงินเดือนนี้ยังไม่ต้องเสียภาษี',
  'tf.noTaxD':'เงินได้สุทธิราว {net} บาท ยังไม่เกิน 150,000 บาท ซื้อกองลดหย่อนตอนนี้จึงไม่ช่วยประหยัดภาษี และเงินจะถูกล็อกหลายปี ถ้าอยากเริ่มลงทุน กองทั่วไปถอนได้คล่องกว่า (ภาษีเริ่มเมื่อเงินเดือนราว {s} บาทขึ้นไป)',
  'tf.rulesEsg':'ลดหย่อนได้ {p}% ของเงินได้ สูงสุด {cap} บาทต่อปี|ต้องถืออย่างน้อย {n} ปีนับจากวันที่ซื้อ (วันชนวัน)|ไม่ต้องซื้อทุกปี ลดหย่อนได้เฉพาะปีที่ซื้อ',
  'tf.rulesRmf':'ลดหย่อนได้ {p}% ของเงินได้ สูงสุด {cap} บาท (รวมกองทุนสำรองเลี้ยงชีพ กบข. และประกันบำนาญ)|ต้องถืออย่างน้อย {n} ปี และขายได้เมื่ออายุ 55 ปีขึ้นไป|ต้องซื้อต่อเนื่อง เว้นได้ไม่เกิน 1 ปีติดกัน',
  'tf.assume':'ประมาณการเท่านั้น คิดจากเงินเดือนอย่างเดียว หักค่าใช้จ่าย 50% (ไม่เกิน 100,000) ลดหย่อนส่วนตัว 60,000 และประกันสังคม 5% ของเงินเดือนไม่เกิน {sso} บาท ไม่รวมรายได้หรือค่าลดหย่อนอื่น เงื่อนไขภาษีปี {y} ตรวจสอบกับกรมสรรพากรก่อนใช้จริง',
  'tf.yearAria':'ปีภาษี', 'tf.yearBtn':'ปีภาษี {y}', 'tf.rulesT':'เงื่อนไข {k} ปีภาษี {y}', 'tf.yrNext':'ซื้อตั้งแต่ 1 ม.ค. ปีหน้า', 'tf.yrPast':'ปีที่แล้ว',
  'tf.src69':'ที่มา: มาตรการ ThaiESG สำหรับหน่วยที่ซื้อ 1 ม.ค. 2567 ถึง 31 ธ.ค. 2569 (กรมสรรพากร, ก.ล.ต.)',
  'tf.src70':'ที่มา: ประกาศลงราชกิจจานุเบกษา 28 มี.ค. 2568 และ Q&A ของ ก.ล.ต. ThaiESG ที่ซื้อปี 2570–2575 ลดหย่อนได้ไม่เกิน 100,000 บาท ถือ 8 ปี',
  'tf.dueT':'เหลือ {n} วันทำการ ซื้อกองลดหย่อนให้ทันปีภาษี {y}', 'tf.dueLastT':'วันนี้วันสุดท้าย ซื้อกองลดหย่อนให้ทันปีภาษี {y}',
  'tf.due':'ซื้อได้ถึง {d} แต่ละ บลจ. ปิดรับคำสั่งคนละเวลา เงินที่ซื้อหลังจากนั้นนับเป็นปีภาษีถัดไป',
  'tf.dueNext':'ปีภาษี {y} ThaiESG ลดหย่อนได้สูงสุด {cap} บาท และต้องถือ {n} ปี',
  'tf.dueOverT':'หมดเวลาซื้อกองลดหย่อนของปีภาษี {y} แล้ว', 'tf.dueOver':'ซื้อตอนนี้นับเป็นปีภาษี {y} ดูเงื่อนไขของปีนั้นในเครื่องคิดภาษีด้านล่าง',
  'tf.dueHome':'กองลดหย่อนต้องถือหลายปี ลองคิดก่อนว่าประหยัดภาษีได้เท่าไร',
  'tf.factT':'ข้อมูลจาก Factsheet', 'tf.minFirst':'ซื้อครั้งแรกขั้นต่ำ', 'tf.fromFs':'Factsheet ณ {d}',
  'tf.minSee':'ดูใน Factsheet', 'tf.minEtf':'ซื้อในตลาดหุ้นเหมือนหุ้น',
  'tf.feeTotal':'ค่าธรรมเนียมรวมที่เก็บจริง', 'tf.perYear':'ต่อปี', 'tf.feeOn':'ถือ 10,000 บาท เสียราว {n} บาทต่อปี (หักในราคาหน่วยแล้ว)',
  'tf.feeBuySell':'ค่าธรรมเนียมซื้อ / ขายคืน', 'tf.feeBuySellSub':'ที่เก็บจริงตอนนี้', 'tf.none':'ไม่เก็บ',
  'tf.div':'ปันผล', 'tf.divY':'มีนโยบายจ่ายปันผล', 'tf.divN':'ไม่จ่าย กำไรสะสมอยู่ในราคาหน่วย',
  'tf.mix':'กองนี้ลงทุนในอะไร',
  'tf.pdf':'เปิด Factsheet ฉบับเต็ม (PDF จาก ก.ล.ต. ข้อมูล ณ {d})',
  'tf.factSrc':'ที่มา: SEC Open Data (ก.ล.ต.) ดึงข้อมูลเมื่อ {d}',
  'tf.lockEsgT':'กองนี้เป็น ThaiESG ซื้อตอนนี้ต้องถืออย่างน้อย {n} ปี', 'tf.lockEsg':'ถ้าขายก่อนครบ {n} ปี ต้องคืนภาษีที่เคยลดหย่อนไป ใช้เงินที่ไม่ต้องใช้ในอีก {n} ปีเท่านั้น',
  'tf.lockRmfT':'กองนี้เป็น RMF ต้องถือถึงอายุ 55 ปี', 'tf.lockRmf':'ต้องถืออย่างน้อย 5 ปีและอายุ 55 ปีขึ้นไปจึงขายได้โดยไม่ผิดเงื่อนไข ถ้าอายุ 22 ปี เงินนี้จะถูกล็อกราว 33 ปี และต้องซื้อต่อเนื่องทุกปีหรือเว้นได้ไม่เกิน 1 ปี',
};
var TF_EN = {
  'fd.kind.easy':'Start with 500', 'fd.kind.tax':'Tax saving', 'fd.kvTax':'Tax type',
  'fd.head.easy':'Start with 1,000 baht or less', 'fd.head.tax':'Tax-saving funds: ThaiESG and RMF',
  'fd.intro.easy':'Funds you can buy any working day with a first purchase of 1,000 baht or less, per the SEC factsheet. Lowest risk first.',
  'fd.intro.tax':'Buy any working day from 500 baht and deduct it from tax, but you must hold them as the rules say. First check whether you pay tax at all.',
  'tf.startT':'Start investing in funds with 500 baht',
  'tf.startD':'Trinity 2.0 suggests starting with 500–1,000 baht at a time. Every fund here has a first purchase of {n} baht or less, checked in the SEC factsheet. Not a recommendation to buy any fund.',
  'tf.calcT':'Would a tax fund save you tax? Try it', 'tf.calcD':'Enter your salary and how much you would put into a tax fund this year. The app estimates the tax.',
  'tf.kindAria':'Tax fund type', 'tf.salary':'Salary (baht a month)', 'tf.invest':'Into a tax fund (baht a year)',
  'tf.enterSal':'Enter a salary first', 'tf.baht':'baht', 'tf.taxNow':'Tax for the year (estimate)',
  'tf.canDeduct':'Most you can deduct with {k}', 'tf.save':'Buying {n} baht of {k} saves about',
  'tf.overCap':'Anything over {n} baht does not cut tax further.',
  'tf.rateLine':'Your top tax rate is {r}%: every 100 baht you deduct saves {r} baht ({p}% of what you buy).',
  'tf.noTaxT':'You do not pay tax at this salary yet',
  'tf.noTaxD':'Your net income is about {net} baht, under 150,000, so a tax fund saves you nothing now and locks the money for years. If you want to start investing, a general fund is easier to sell. (Tax starts at a salary of about {s} baht.)',
  'tf.rulesEsg':'Deduct up to {p}% of income, at most {cap} baht a year|Hold at least {n} years from the day you buy|No need to buy every year; the deduction counts only in the year you buy',
  'tf.rulesRmf':'Deduct up to {p}% of income, at most {cap} baht (together with provident fund, GPF and pension insurance)|Hold at least {n} years and until age 55 before selling|Buy every year; you may skip at most one year in a row',
  'tf.assume':'An estimate only, from salary alone: 50% expense deduction (up to 100,000), 60,000 personal allowance, social security at 5% of pay up to {sso} baht. No other income or deductions. Tax year {y} rules; check with the Revenue Department before relying on it.',
  'tf.yearAria':'Tax year', 'tf.yearBtn':'Tax year {y}', 'tf.rulesT':'{k} rules, tax year {y}', 'tf.yrNext':'Bought from 1 Jan next year', 'tf.yrPast':'Last year',
  'tf.src69':'Source: ThaiESG measure for units bought 1 Jan 2567 to 31 Dec 2569 (Revenue Department, SEC)',
  'tf.src70':'Source: Royal Gazette, 28 Mar 2568, and the SEC Q&A: ThaiESG bought in 2570–2575 deducts at most 100,000 baht and must be held 8 years',
  'tf.dueT':'{n} working days left to buy tax funds for tax year {y}', 'tf.dueLastT':'Today is the last day to buy tax funds for tax year {y}',
  'tf.due':'You can buy until {d}. Each fund house closes orders at its own time. Anything bought later counts for the next tax year.',
  'tf.dueNext':'In tax year {y}, ThaiESG deducts at most {cap} baht and must be held {n} years.',
  'tf.dueOverT':'Too late to buy tax funds for tax year {y}', 'tf.dueOver':'A purchase now counts for tax year {y}. See that year\'s rules in the calculator below.',
  'tf.dueHome':'Tax funds lock your money for years. Work out the saving first.',
  'tf.factT':'From the factsheet', 'tf.minFirst':'Minimum first purchase', 'tf.fromFs':'Factsheet as of {d}',
  'tf.minSee':'See the factsheet', 'tf.minEtf':'Bought on the stock exchange like a stock',
  'tf.feeTotal':'Total fees actually charged', 'tf.perYear':'a year', 'tf.feeOn':'About {n} baht a year on 10,000 baht (already taken from the unit price)',
  'tf.feeBuySell':'Buy / sell fee', 'tf.feeBuySellSub':'charged now', 'tf.none':'none',
  'tf.div':'Dividends', 'tf.divY':'Pays dividends', 'tf.divN':'No; gains stay in the unit price',
  'tf.mix':'What this fund holds',
  'tf.pdf':'Open the full factsheet (SEC PDF, as of {d})',
  'tf.factSrc':'Source: SEC Open Data, read on {d}',
  'tf.lockEsgT':'ThaiESG: bought now, hold at least {n} years', 'tf.lockEsg':'Sell before {n} years and you must pay back the tax you saved. Use only money you will not need for {n} years.',
  'tf.lockRmfT':'RMF: hold until age 55', 'tf.lockRmf':'You can sell within the rules only after 5 years and from age 55. At 22, that locks the money for about 33 years, and you must keep buying every year (skip at most one).',
};
if (typeof I18N !== 'undefined'){ Object.assign(I18N.th, TF_TH); Object.assign(I18N.en, TF_EN); }
if (typeof TYPE_NAME !== 'undefined') TYPE_NAME.tax = 'กองทุนลดหย่อนภาษี (ThaiESG / RMF)';
if (typeof DATA_EN !== 'undefined') Object.assign(DATA_EN, {'ThaiESG':'ThaiESG', 'RMF':'RMF'});

/* ---------- events: calculator updates in place so the input keeps focus ---------- */
if (typeof document !== 'undefined'){
  document.addEventListener('input', e => {
    const id = e.target && e.target.id; if (id !== 'txsal' && id !== 'txinv') return;
    const v = Math.max(0, Math.round(+e.target.value || 0));
    if (id === 'txsal') state.txSal = v; else state.txInv = v;
    const o = document.getElementById('txout'); if (o) o.innerHTML = taxOutHTML();
  });
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-txk],[data-txy]') : null; if (!b) return;
    if (b.dataset.txy){
      state.txY = +b.dataset.txy;
      document.querySelectorAll('[data-txy]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.txy === state.txY));
      const a = document.getElementById('txassume'); if (a) a.innerHTML = t('tf.assume', {y:state.txY, sso:fmtB(taxRules(state.txY).sso)});
    } else state.txK = b.dataset.txk;
    document.querySelectorAll('[data-txk]').forEach(x => x.setAttribute('aria-pressed', x.dataset.txk === (state.txK === 'rmf' ? 'rmf' : 'thaiesg')));
    const o = document.getElementById('txout'); if (o) o.innerHTML = taxOutHTML();
    const r = document.getElementById('txrules'); if (r) r.innerHTML = taxRulesHTML(state.txK);
  });
}
