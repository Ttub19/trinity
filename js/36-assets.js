/* ================= assets page data =================
   The numbers behind the Assets screen (portScreen in 24-port.js): one list of every holding, totals,
   sorting, the single "what next" card and the eye button that hides amounts.
   Funds have no daily NAV here, so a fund is worth the money put in and has no cost-based P/L.
   Gold has no previous price, so only stocks count toward "change since yesterday". */

/* every holding as one row; cash is always the last row */
function asHoldings(){
  const p = port(), g = LIVE.gold || {}, j = journal(), rows = [];
  const why = (k, id) => { const e = j.find(x => x.t === k && x.id === id && x.why); return e ? e.why : ''; };
  Object.entries(p.stocks || {}).forEach(([id, h]) => {
    const s = IPOS[id]; if (!s || !h.q) return;
    const q = LIVE.th[s.ticker];
    rows.push({k:'stock', id, name:s.brand.split(' · ')[0], tk:s.ticker, q:h.q, v:h.q * pxOf(id), c:h.cost,
      day:q && Number.isFinite(q.c) ? h.q * q.c : null, why:why('stock', id)});
  });
  Object.entries(p.funds || {}).forEach(([id, h]) => {
    const f = FUNDS[id]; if (!f || !h.amt) return;
    rows.push({k:'fund', id, name:f.code, tk:'', risk:f.risk || null, tax:f.tax || '', v:h.amt, c:null, day:null, why:''});
  });
  if (p.gold && p.gold.w > 0) rows.push({k:'gold', id:'gold', name:'', tk:'', q:p.gold.w, v:p.gold.w * (g.barBuy || 0), c:p.gold.cost, day:null, why:why('gold', 'gold')});
  rows.push({k:'cash', id:'cash', name:'', tk:'', v:walletState().bal, c:null, day:null, why:''});
  return rows;
}

/* totals for the summary card; pl and day are null when there is nothing to show (drawn as a dash) */
function asTotals(rows){
  const sum = f => rows.reduce((a, r) => a + f(r), 0);
  const v = sum(r => r.v), inv = sum(r => r.k === 'cash' ? 0 : r.v);
  const costed = rows.filter(r => r.c !== null), priced = rows.filter(r => r.day !== null);
  const cv = costed.reduce((a, r) => a + r.v, 0), cc = costed.reduce((a, r) => a + r.c, 0);
  const pl = costed.length && Math.abs(cv - cc) >= 0.005 ? cv - cc : null;
  const day = priced.length ? priced.reduce((a, r) => a + r.day, 0) : null;
  const pv = priced.reduce((a, r) => a + r.v, 0);
  const mix = {cash:0, stock:0, fund:0, gold:0};
  if (v > 0) rows.forEach(r => { mix[r.k] += r.v / v * 100; });
  return {v, inv, c:sum(r => r.c !== null ? r.c : r.v), pl, plPct:pl !== null && cc ? pl / cc * 100 : null,
    day, dayPct:day !== null && pv - day ? day / (pv - day) * 100 : null, mix};
}

/* sort by value or by gain; rows with no P/L sit below those with one; cash stays last */
function asSort(rows, by){
  const key = r => by === 'pl' ? (r.c !== null ? r.v - r.c : -Infinity) : r.v;
  const cash = rows.filter(r => r.k === 'cash');
  return rows.filter(r => r.k !== 'cash').sort((a, b) => key(b) - key(a)).concat(cash);
}

/* the one "what next" card: first rule that matches wins */
function asNext(){
  const lv = typeof allocLevel === 'function' ? allocLevel(ALLOC_A) : null;
  if (lv){
    const now = allocNow(), tg = allocTarget(lv);
    if (now && now.tot > 0 && tg && Math.abs(now.stock - tg.stock) > 10) return {key:'plan', stock:Math.round(now.stock), target:Math.round(tg.stock)};
  }
  const p = port();
  const hasTax = Object.entries(p.funds || {}).some(([id, h]) => h.amt > 0 && FUNDS[id] && FUNDS[id].tax);
  if (todayISO().slice(5, 7) === '12' && !hasTax) return {key:'tax'};
  if (!lv) return {key:'quiz'};
  const due = journal().filter(e => !e.ans && e.d && addDays(e.d, 30) <= todayISO()).length;
  if (due) return {key:'due', n:due};
  return null;
}

/* eye button: hide every amount on the Assets screen */
const asHidden = () => !!LS.get('trinity.hide.v1', false);
function asToggleHide(){ LS.set('trinity.hide.v1', !asHidden()); }
const asMoney = (n, d = 2) => asHidden() ? '••••' : nf(n, d);
