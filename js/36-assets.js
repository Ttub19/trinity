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
    const n = typeof fundNav === 'function' ? fundNav(id) : null, priced = !!(n && h.u > 0);
    rows.push({k:'fund', id, name:f.code, tk:'', risk:f.risk || null, tax:f.tax || '', v:priced ? fundValue(h, n.nav) : h.amt, c:priced ? h.amt : null, u:h.u || 0, navDate:priced ? n.date : '', day:null, why:''});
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
function nextStep(){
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

/* ---------- drawing ---------- */
/* colour per asset type (picked 2026-12-20): stocks electric blue, funds magenta, gold amber, cash cyan; same values in css/vivid.css */
const AS_COL = {cash:'#22D3EE', stock:'#3B82F6', fund:'#E879F9', gold:'#FBBF24'};
const AS_KINDS = ['stock', 'fund', 'gold', 'cash'];
/* donut of the mix; an empty portfolio draws one grey ring */
function asDonut(mix){
  const C = 2 * Math.PI * 36; let at = 0;
  const parts = AS_KINDS.filter(k => mix[k] > 0.05);
  const arcs = parts.length ? parts.map(k => { const len = mix[k] / 100 * C, s = `<circle cx="46" cy="46" r="36" stroke="${AS_COL[k]}" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-at).toFixed(1)}"/>`; at += len; return s; }).join('')
    : `<circle cx="46" cy="46" r="36" stroke="${AS_COL.cash}"/>`;
  const label = AS_KINDS.map(k => `${t('pt.tab.' + k)} ${nf(mix[k], 0)}%`).join(', ');
  return `<svg class="asdonut" width="84" height="84" viewBox="0 0 92 92" role="img" aria-label="${t('asp.mixAria', {s:label})}"><g transform="rotate(-90 46 46)" fill="none" stroke-width="12">${arcs}</g></svg>`;
}
/* % change with an arrow; baht in brackets is hidden with the eye button */
function asChg(pct, amt){
  if (pct === null || pct === undefined || !Number.isFinite(pct)) return '<span class="chg flat">–</span>';
  const k = pct > 0.004 ? 'up' : pct < -0.004 ? 'down' : 'flat';
  const baht = amt === undefined || amt === null ? '' : ` (${amt >= 0 ? '+' : '−'}${asMoney(Math.abs(amt))})`;
  return `<span class="chg ${k}">${TRI[k]}<span class="num">${nf(Math.abs(pct))}%${baht}</span></span>`;
}
const asAsof = () => {
  if (typeof isMockData === 'function' && isMockData()) return t('asp.mock');
  const raw = String(LIVE.asof || ''), d = raw.slice(0, 10);   /* ISO date, or already written out like "18 ธ.ค. 69" */
  return raw ? t('asp.asof', {d:/^\d{4}-\d\d-\d\d$/.test(d) ? fmtD(d) : raw}) : t('asp.mock');
};
/* summary card: overview (with donut) or one asset type (border in its colour) */
function asSumHTML(kind, rows, T){
  const top = `<span class="m">${t(kind === 'all' ? 'asp.total' : 'asp.total.' + kind)} (${asAsof()})</span><b class="num asbig">${asMoney(T.v)} <small>THB</small></b>`;
  const cost = kind === 'cash' ? '' : `<span class="m num">${t('asp.cost', {n:asMoney(T.c)})}</span>`;
  const lines = kind === 'cash'
    ? `<div class="askv"><span>${t('asp.cashIn')}</span><b class="num">${asMoney(walletState().tx.filter(x => x.k === 'in').reduce((s, x) => s + x.a, 0))}</b></div>`
    : kind === 'fund'
      ? (() => { /* funds with units are valued at the SEC NAV; money put in before that has no gain to show */
          const pr = rows.filter(r => r.k === 'fund' && r.c != null), c = pr.reduce((s, r) => s + r.c, 0), pl = pr.reduce((s, r) => s + r.v - r.c, 0);
          return `<div class="askv"><span>${t('asp.pl')}</span>${pr.length ? asChg(c ? pl / c * 100 : 0, pl) : `<span class="chg flat">${t('asp.noNav')}</span>`}</div>`; })()
      : `${kind === 'gold' ? '' : `<div class="askv"><span>${t('asp.day')} <small>${t('asp.dayOnly')}</small></span>${asChg(T.dayPct, T.day)}</div>`}
         <div class="askv"><span>${t('asp.pl')}</span>${asChg(T.plPct, T.pl)}</div>`;
  return `<div class="assum k-${kind}">${kind === 'all' ? `<div class="assum-top">${asDonut(T.mix)}<div class="assum-n">${top}${cost}</div></div>` : `<div class="assum-n">${top}${cost}</div>`}
    <div class="asdash"></div>${lines}</div>`;
}
/* the single "what next" card */
function asNextHTML(){
  const n = nextStep(); if (!n) return '';
  const attr = {plan:'data-goalloc', tax:'data-gotax', quiz:'data-goalloc', due:'data-gojournal'}[n.key];
  return `<button type="button" class="asnext" ${attr}><b>${t('asp.nextT')}</b><span>${t('asp.next.' + n.key, {s:n.stock, t:n.target, n:n.n})}</span>${CHEV}</button>`;
}
/* one holding row; mode 'all' shows % of portfolio and the buy reason, 'tab' shows units and average cost */
function asRowHTML(r, T, mode){
  const pct = T.v > 0 ? nf(r.v / T.v * 100, 1) + '%' : '0%';
  const ic = r.k === 'stock' ? esc(r.tk.slice(0, 2)) : r.k === 'cash' ? '฿' : t('pt.ic.' + r.k);
  const name = r.k === 'cash' ? t('asp.cashName') : r.k === 'gold' ? t('asp.goldName') : esc(r.name);
  const sub = [];
  if (mode === 'all') sub.push('◔ ' + pct);
  if (r.k === 'stock') sub.push(mode === 'all' ? (r.why ? t('asp.why', {w:esc(r.why)}) : '') : t('asp.shares', {q:fmtQ(r.q), a:asMoney(r.c / r.q)}));
  if (r.k === 'fund') sub.push((mode === 'tab' && r.u > 0 ? t('fn.units', {u:nf(r.u, 4)}) + ' · ' : '') + t('pt.riskN', {n:r.risk || '–'}) + (r.tax ? ' · ' + (r.tax === 'rmf' ? 'RMF' : 'ThaiESG') : ''));
  if (r.k === 'gold') sub.push(nf(r.q, 4) + ' ' + t('pt.unitGold'));
  if (r.k === 'cash') sub.push(t('pt.readyToBuy'));
  const right = r.k === 'cash' ? '' : r.k === 'fund' && r.c == null ? `<small class="muted">${t('asp.byIn')}</small>` : asChg(r.c && Math.abs(r.v - r.c) >= 0.005 ? (r.v - r.c) / r.c * 100 : null, mode === 'tab' ? r.v - r.c : undefined);
  const lg = typeof stockLogo === 'function' ? (r.k === 'stock' ? stockLogo(r.id, 'asic k-stock') : r.k === 'fund' ? fundLogo(r.id, 'asic k-fund') : '') : '';
  const body = `${lg || `<span class="asic k-${r.k}" aria-hidden="true">${ic}</span>`}
    <span class="asid"><b>${name}${r.k === 'stock' ? ` <small>${esc(r.tk)}</small>` : ''}</b><em>${sub.filter(Boolean).join(' · ')}</em></span>
    <span class="asv"><b class="num">${asMoney(r.v)}</b>${right}</span>`;
  if (r.k === 'cash') return `<div class="asrow">${body}${iconBtn('aspill', 'data-pf-topup', IC.plus, t('pf.topup'))}</div>`;
  const open = r.k === 'stock' ? `data-open="${r.id}"` : r.k === 'fund' ? `data-fund="${r.id}"` : 'data-pt="gold"';
  const row = `<button type="button" class="asrow" ${open}>${body}${CHEV}</button>`;
  /* stock, gold and fund tabs: a demo sell button beside the row (js/42-tx.js); funds only with units bought at a real NAV */
  return mode === 'tab' && (r.k === 'stock' || r.k === 'gold' || (r.k === 'fund' && r.u > 0)) && typeof sellScreen === 'function'
    ? `<div class="assell">${row}<button type="button" class="aspill" data-sell="${r.k}:${r.k === 'gold' ? 'gold' : r.id}" aria-label="${t('tx2.sellAria', {x:r.k === 'gold' ? t('asp.goldName') : esc(r.name)})}">${t('tx2.sell')}</button></div>` : row;
}
const fmtQ = q => Number.isInteger(q) ? String(q) : nf(q, 4);
