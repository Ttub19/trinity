/* ================= "ถ้าราคาลง เงินเหลือเท่าไร" slider (judges' comment 3) =================
   A worked example, not a prediction: amount × (1 + %/100). Updates in place, no full rerender.
   Values live in state (wiAmt, wiPct) so they survive rerender and a TH/EN switch. */
const WI_MAX = 1e12;
function lossCalc(amount, pct){
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return null;
  if (typeof pct !== 'number' || !Number.isFinite(pct) || pct < -100 || pct > 100) return null;
  const left = Math.max(0, Math.round(amount * (1 + pct / 100) * 100) / 100);
  return {left, diff:Math.round((left - amount) * 100) / 100};
}
/* "12,500" → 12500; empty, not a number, ≤ 0 or absurdly large → null */
function wiParse(s){
  const t = String(s == null ? '' : s).replace(/[,\s฿]/g, '');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 && n <= WI_MAX ? n : null;
}
const wiMoney = n => Number(n).toLocaleString('en-US', {maximumFractionDigits:2});
const wiT = (k, th) => (typeof t === 'function' && t(k)) || th;
function wiText(amount, pct){
  if (amount === null) return {main:wiT('wi.needNum', 'กรอกจำนวนเงินเป็นตัวเลขมากกว่า 0'), sub:'', cls:'bad'};
  const r = lossCalc(amount, pct);
  if (!r) return {main:wiT('wi.needNum', 'กรอกจำนวนเงินเป็นตัวเลขมากกว่า 0'), sub:'', cls:'bad'};
  const money = wiMoney(r.left) + ' ' + wiT('wi.baht', 'บาท');
  if (pct < 0) return {main:wiT('wi.left', 'เงินเหลือ') + ' ' + money, sub:'(' + wiT('wi.down', 'ลด') + ' ' + wiMoney(-r.diff) + ' ' + wiT('wi.baht', 'บาท') + ')', cls:'dn'};
  if (pct > 0) return {main:wiT('wi.become', 'เงินเป็น') + ' ' + money, sub:'(' + wiT('wi.up', 'เพิ่ม') + ' ' + wiMoney(r.diff) + ' ' + wiT('wi.baht', 'บาท') + ')', cls:'up'};
  return {main:wiT('wi.same', 'เงินเท่าเดิม') + ' ' + money, sub:'', cls:''};
}
/* opts.amount: start amount; opts.fixed: amount follows the order on the buy screen (no input box) */
function whatIfCard(opts){
  opts = opts || {};
  const st = typeof state === 'object' && state ? state : {};
  const pct = Number.isFinite(st.wiPct) ? st.wiPct : -20;
  const amt = opts.fixed ? opts.amount : (st.wiAmt !== undefined ? st.wiAmt : (opts.amount || 10000));
  const shown = amt === null || amt === undefined ? '' : wiMoney(amt);
  const out = wiText(opts.fixed ? (amt > 0 ? amt : null) : wiParse(shown), pct);
  return `<div class="card whatif" data-wi2${opts.fixed ? ` data-amount="${amt}"` : ''}>
    <b>${wiT('wi.title', 'ถ้าราคาลง เงินเหลือเท่าไร')}</b>
    ${opts.fixed ? `<p class="hintline" style="margin:4px 0 0">${wiT('wi.fromOrder', 'คิดจากราคา × จำนวนหุ้นที่เลือก')} <b class="num" data-wiamtshow>${shown}</b> ${wiT('wi.baht', 'บาท')}</p>`
      : `<label class="wiAmt"><span>${wiT('wi.amount', 'เงินที่ลงทุน (บาท)')}</span><input type="text" inputmode="decimal" data-wiamt value="${shown}" aria-describedby="wiout"></label>`}
    <label class="wiLbl"><span>${wiT('wi.change', 'ราคาเปลี่ยน')}</span><output class="num" data-wipct>${pct > 0 ? '+' : ''}${pct}%</output></label>
    <input class="wiRange" type="range" min="-50" max="50" step="5" value="${pct}" data-wirange aria-label="${wiT('wi.slider', 'เลื่อนเพื่อเลือกว่าราคาขึ้นหรือลงกี่เปอร์เซ็นต์')}">
    <div class="wiScale" aria-hidden="true"><span>-50%</span><span>0</span><span>+50%</span></div>
    <div class="wiOut ${out.cls}" id="wiout" data-wiout aria-live="polite"><b class="num">${out.main}</b> <span class="num">${out.sub}</span></div>
    <p class="hintline">${wiT('wi.note', 'ตัวอย่างคำนวณ ไม่ใช่การทำนาย ราคาจริงอาจลงมากกว่านี้ และไม่รวมค่าธรรมเนียม')}</p>
  </div>`;
}
function wiPaint(card){
  if (!card) return;
  const range = card.querySelector('[data-wirange]'), inp = card.querySelector('[data-wiamt]');
  const pct = Number(range.value);
  const amount = card.dataset.amount !== undefined ? (Number(card.dataset.amount) > 0 ? Number(card.dataset.amount) : null) : wiParse(inp && inp.value);
  const o = wiText(amount, pct), out = card.querySelector('[data-wiout]');
  card.querySelector('[data-wipct]').textContent = (pct > 0 ? '+' : '') + pct + '%';
  out.className = 'wiOut ' + o.cls;
  out.innerHTML = `<b class="num">${o.main}</b> <span class="num">${o.sub}</span>`;
  const show = card.querySelector('[data-wiamtshow]'); if (show && amount) show.textContent = wiMoney(amount);
}
/* buy screen: the order total changed */
function wiSetAmount(amount){
  const card = document.querySelector('[data-wi2][data-amount]');
  if (card){ card.dataset.amount = String(amount); wiPaint(card); }
}
document.addEventListener('input', e => {
  const card = e.target.closest && e.target.closest('[data-wi2]');
  if (!card) return;
  if (e.target.matches('[data-wirange]')) state.wiPct = Number(e.target.value);
  if (e.target.matches('[data-wiamt]')) state.wiAmt = wiParse(e.target.value);
  wiPaint(card);
});
