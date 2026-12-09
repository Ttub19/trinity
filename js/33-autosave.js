/* ================= ออมอัตโนมัติ (simulated auto-save / DCA plan) =================
   Pick a stock or fund, an amount (100 baht or more) and a schedule: every month on day N, or every week on a weekday.
   Nothing runs in the background: each time the app opens, it buys (simulated, demo money) for every date that came due
   since the last run, at today's demo price. If the demo wallet is short, that date is skipped and shown as skipped.
   The streak counts on-time saves in a row, never profit. Saved in this browser only. */
var AS_KEY = 'trinity.autosave.v1', AS_MIN = 100, AS_MAX = 100000, AS_CATCHUP = 12;
function asLoad(){
  try { const o = JSON.parse(localStorage.getItem(AS_KEY) || '{}') || {}; return {plans:Array.isArray(o.plans) ? o.plans : []}; }
  catch(e){ return {plans:[]}; }
}
function asSave(o){ try { localStorage.setItem(AS_KEY, JSON.stringify(o)); } catch(e){} }
const asISO = d => d.toISOString().slice(0, 10);
const asDate = s => new Date(s + 'T00:00:00Z');
/* a valid plan, or null */
function asNew(p, today){
  if (!p || (p.kind !== 'stock' && p.kind !== 'fund') || !p.ref) return null;
  const amt = Math.round(+p.amt);
  if (!(amt >= AS_MIN && amt <= AS_MAX)) return null;
  if (p.freq !== 'month' && p.freq !== 'week') return null;
  const day = Math.round(+p.day);
  if (p.freq === 'month' ? !(day >= 1 && day <= 28) : !(day >= 0 && day <= 6)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return null;
  return {id:'as' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), kind:p.kind, ref:String(p.ref), name:String(p.name || p.ref),
    amt, freq:p.freq, day, start:today, last:null, paused:false, runs:[]};
}
/* every scheduled date after the last run (or from the start date) up to today, oldest first, at most AS_CATCHUP */
function asDue(plan, today){
  if (!plan || plan.paused || !/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return [];
  const from = plan.last ? asDate(plan.last) : new Date(asDate(plan.start).getTime() - 864e5), end = asDate(today), out = [];
  if (plan.freq === 'week'){
    const d = new Date(from.getTime() + 864e5);
    while (d <= end){ if (d.getUTCDay() === plan.day) out.push(asISO(d)); d.setUTCDate(d.getUTCDate() + 1); }
  } else {
    let y = from.getUTCFullYear(), m = from.getUTCMonth();
    for (let i = 0; i < 1200; i++){
      const d = new Date(Date.UTC(y, m + i, plan.day));
      if (d > end) break;
      if (d > from) out.push(asISO(d));
    }
  }
  return out.slice(-AS_CATCHUP);
}
/* saves in a row that went through, counting back from the latest */
function asStreak(plan){
  let n = 0; const r = (plan && plan.runs) || [];
  for (let i = r.length - 1; i >= 0 && r[i].ok; i--) n++;
  return n;
}
/* run every due date. buy(plan, date) returns true when the simulated buy went through, false when money was short */
function asRunAll(today, buy){
  const o = asLoad(), sum = {ok:0, skipped:0, names:[]};
  o.plans.forEach(p => {
    asDue(p, today).forEach(d => {
      const ok = !!buy(p, d);
      p.runs.push({d, ok, amt:ok ? p.amt : 0}); p.runs = p.runs.slice(-60); p.last = d;
      if (ok){ sum.ok++; if (!sum.names.includes(p.name)) sum.names.push(p.name); } else sum.skipped++;
    });
  });
  if (sum.ok || sum.skipped) asSave(o);
  return sum;
}
function asTotal(plan){ return (plan.runs || []).reduce((a, r) => a + (r.ok ? r.amt : 0), 0); }
function asAdd(p, today){ const plan = asNew(p, today); if (!plan) return null; const o = asLoad(); o.plans.push(plan); asSave(o); return plan; }
function asUpdate(id, patch){ const o = asLoad(), p = o.plans.find(x => x.id === id); if (!p) return null; Object.assign(p, patch); asSave(o); return p; }
function asRemove(id){ const o = asLoad(); o.plans = o.plans.filter(x => x.id !== id); asSave(o); }

/* ---------- next date after the last run (for "next round" and the demo "simulate next round" button) ---------- */
function asNext(plan){
  const base = plan.last || asISO(new Date(asDate(plan.start).getTime() - 864e5));
  const far = asISO(new Date(asDate(base).getTime() + 35 * 864e5)), d = asDue({...plan, paused:false, last:base}, far);
  return d[0] || null;
}
/* ---------- buying (uses the app's simulated buy) ---------- */
function asBuy(plan){
  if (typeof recordBuy !== 'function' || typeof balanceOK !== 'function') return false;
  if (plan.kind === 'stock'){
    const ipo = typeof IPOS !== 'undefined' && IPOS[plan.ref]; if (!ipo) return false;
    const s = typeof sharesFor === 'function' ? sharesFor(plan.amt, ipo.simPrice, typeof FEE !== 'undefined' ? FEE : 0) : null;
    if (!s || !s.qty || !balanceOK(s.cost)) return false;
    recordBuy({t:'stock', id:ipo.id, name:ipo.ticker, q:s.qty, unitLabel:t('as.unitShare'), amt:s.cost, why:''});
    return true;
  }
  if (!balanceOK(plan.amt)) return false;
  recordBuy({t:'fund', id:plan.ref, name:plan.name, amt:plan.amt, why:''});
  return true;
}
function asRunOne(id, date){
  const o = asLoad(), p = o.plans.find(x => x.id === id); if (!p || !date) return null;
  const ok = asBuy(p);
  const o2 = asLoad(), p2 = o2.plans.find(x => x.id === id) || p;   // reload: recordBuy may have saved other keys meanwhile
  p2.runs.push({d:date, ok, amt:ok ? p2.amt : 0}); p2.runs = p2.runs.slice(-60); p2.last = date; asSave(o2);
  return ok;
}
const asToday = () => typeof todayISO === 'function' ? todayISO() : asISO(new Date());
const asFmt = n => Math.round(n).toLocaleString('en-US');
function asWhen(p){ return p.freq === 'month' ? t('as.whenM', {d:p.day}) : t('as.whenW', {d:t('as.wd').split('|')[p.day]}); }
function asCheer(n){ return n >= 12 ? t('as.cheer12') : n >= 6 ? t('as.cheer6') : n >= 3 ? t('as.cheer3') : ''; }
function asForm(){ return state.asForm || (state.asForm = {amt:500, freq:'month', day:Math.min(28, +asToday().slice(8, 10)) || 1}); }

/* ---------- card on a stock card or fund page ---------- */
function asCard(kind, ref, name){
  const has = asLoad().plans.find(p => p.kind === kind && p.ref === ref);
  if (has) return `<div class="card asCard"><div class="asHead"><b>${t('as.title')}</b><span class="chip sim">${t('as.sim')}</span></div>
    <p class="small" style="margin:4px 0">${t('as.has')}: ${esc(t('as.every', {amt:asFmt(has.amt), when:asWhen(has)}))}</p>
    <button type="button" class="textbtn" data-as-list>${t('as.manage')}</button></div>`;
  const f = asForm(), wd = t('as.wd').split('|');
  const days = f.freq === 'month' ? Array.from({length:28}, (_, i) => `<option value="${i + 1}" ${f.day === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')
    : wd.map((w, i) => `<option value="${i}" ${f.day === i ? 'selected' : ''}>${w}</option>`).join('');
  return `<div class="card asCard" data-as-kind="${kind}" data-as-ref="${esc(ref)}" data-as-name="${esc(name)}">
    <div class="asHead"><b>${t('as.title')}</b><span class="chip sim">${t('as.sim')}</span></div>
    <p class="hintline" style="margin:2px 0 10px">${t('as.hint')}</p>
    <label class="small" for="as-amt">${t('as.amt')}</label>
    <input id="as-amt" class="asAmt" type="text" inputmode="numeric" value="${esc(f.amt)}" aria-describedby="as-msg">
    <div class="quick">${[100, 500, 1000].map(n => `<button type="button" data-as-amt="${n}">${asFmt(n)}</button>`).join('')}</div>
    <div class="themeseg two asFreq" role="radiogroup" aria-label="${t('as.title')}">${['month', 'week'].map(k => `<button type="button" role="radio" aria-checked="${f.freq === k}" data-as-freq="${k}">${t('as.' + k)}</button>`).join('')}</div>
    <label class="small asDay">${f.freq === 'month' ? t('as.onDay') : t('as.onWeekday')} <select id="as-day">${days}</select></label>
    <p class="hintline" id="as-msg" aria-live="polite">${t('as.min', {n:AS_MIN})}</p>
    <button type="button" class="btn" data-as-start>${t('as.start')}</button></div>`;
}
/* ---------- plan list screen ---------- */
function asScreen(){
  const o = asLoad(), top = typeof pageTop === 'function' ? pageTop(t('as.listTitle'), t('as.sim')) : `<h2>${t('as.listTitle')}</h2>`;
  if (!o.plans.length) return top + `<div class="buywrap"><div class="card"><p style="margin:0">${t('as.empty')}</p></div></div>`;
  return top + `<div class="buywrap">${o.plans.map(p => {
    const ok = p.runs.filter(r => r.ok).length, sk = p.runs.length - ok, st = asStreak(p), cheer = asCheer(st), nx = asNext(p);
    return `<div class="card asPlan"><div class="asHead"><b>${esc(p.name)}</b>${p.paused ? `<span class="chip c-warn">${t('as.paused')}</span>` : st ? `<span class="chip c-good">${t('as.streak', {n:st})}</span>` : ''}</div>
      <p class="small muted" style="margin:2px 0 8px">${esc(t('as.every', {amt:asFmt(p.amt), when:asWhen(p)}))}</p>
      <div class="metric"><span>${t('as.saved')}</span><b class="num">${asFmt(asTotal(p))} ฿ · ${t('as.rounds', {n:ok})}</b></div>
      ${sk ? `<p class="hintline">${t('as.skipped', {n:sk})}</p>` : ''}
      ${!p.paused && nx ? `<p class="hintline">${t('as.next', {d:typeof fmtD === 'function' ? fmtD(nx) : nx})}</p>` : ''}
      ${cheer ? `<p class="asCheer">${cheer}</p>` : ''}
      <div class="asBtns">${p.paused ? '' : `<button type="button" class="ghostbtn" data-as-sim="${p.id}" title="${t('as.simNextHint')}">${t('as.simNext')}</button>`}
        <button type="button" class="ghostbtn" data-as-pause="${p.id}">${p.paused ? t('as.resume') : t('as.pause')}</button>
        <button type="button" class="textbtn" data-as-del="${p.id}">${t('as.del')}</button></div></div>`; }).join('')}
    <p class="small muted" style="margin:0 4px">${t('as.note')}</p></div>`;
}
function asEntry(){
  const o = asLoad(), tot = o.plans.reduce((a, p) => a + asTotal(p), 0);
  return `<button type="button" class="duecard asEntry" data-as-list><b>${t('as.entry')}</b><small>${o.plans.length ? t('as.entrySub', {n:o.plans.length, total:asFmt(tot)}) : t('as.entrySub0')}</small></button>`;
}
if (typeof PORT_SCREENS !== 'undefined') PORT_SCREENS.autosave = asScreen;

/* ---------- events ---------- */
const asToast = m => { if (typeof toast === 'function') toast(m); };
if (typeof document !== 'undefined'){
  document.addEventListener('click', e => {
    const el = e.target && e.target.closest ? e.target : null; if (!el) return;
    if (el.closest('[data-as-list]')) return go({screen:'autosave', back:{screen:state.screen, ipo:state.ipo, fund:state.fund, tab:state.tab, pt:state.pt}});
    const a = el.closest('[data-as-amt]');
    if (a){ const i = document.getElementById('as-amt'); if (i) i.value = a.dataset.asAmt; asForm().amt = a.dataset.asAmt; return; }
    const fq = el.closest('[data-as-freq]');
    if (fq){ const f = asForm(); f.freq = fq.dataset.asFreq; f.day = f.freq === 'month' ? Math.min(28, +asToday().slice(8, 10)) || 1 : 1; return rerender(true); }
    if (el.closest('[data-as-start]')){
      const card = el.closest('.asCard'), raw = (document.getElementById('as-amt').value || '').replace(/[,\s฿]/g, '');
      const f = asForm(), amt = /^\d+$/.test(raw) ? +raw : NaN, msg = document.getElementById('as-msg');
      f.day = +document.getElementById('as-day').value;
      if (!(amt >= AS_MIN && amt <= AS_MAX)){ msg.textContent = t('as.badAmt', {min:AS_MIN, max:asFmt(AS_MAX)}); msg.classList.add('bad'); return; }
      const today = asToday(), plan = asAdd({kind:card.dataset.asKind, ref:card.dataset.asRef, name:card.dataset.asName, amt, freq:f.freq, day:f.day}, today);
      if (!plan) return;
      const ok = asRunOne(plan.id, today);
      state.asForm = null; asToast(ok ? t('as.started', {name:plan.name}) : t('as.startedNoMoney'));
      return rerender(true);
    }
    const sim = el.closest('[data-as-sim]');
    if (sim){ const p = asLoad().plans.find(x => x.id === sim.dataset.asSim); if (p){ const ok = asRunOne(p.id, asNext(p)); asToast(ok ? t('as.ran', {n:1, names:p.name}) : t('as.ranSkip', {n:1})); rerender(true); } return; }
    const pz = el.closest('[data-as-pause]');
    if (pz){ const p = asLoad().plans.find(x => x.id === pz.dataset.asPause);
      /* resuming does not buy the rounds missed while paused: it starts again from today */
      if (p){ asUpdate(p.id, p.paused ? {paused:false, last:p.last && p.last > asToday() ? p.last : asToday()} : {paused:true}); rerender(true); } return; }
    const del = el.closest('[data-as-del]');
    if (del){ const p = asLoad().plans.find(x => x.id === del.dataset.asDel); if (p && confirm(t('as.delAsk', {name:p.name}))){ asRemove(p.id); rerender(true); } return; }
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'as-day') asForm().day = +e.target.value; });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'as-amt') asForm().amt = e.target.value; });
  /* on open: buy every round that came due while the app was closed */
  setTimeout(() => {
    const s = asRunAll(asToday(), asBuy);
    if (s.ok) asToast(t('as.ran', {n:s.ok, names:s.names.join(', ')}));
    else if (s.skipped) asToast(t('as.ranSkip', {n:s.skipped}));
    if ((s.ok || s.skipped) && typeof rerender === 'function') rerender(true);
  }, 1200);
}
