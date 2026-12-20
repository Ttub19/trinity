/* Funds in "my assets" valued with the real NAV from SEC (ก.ล.ต.):
   a buy turns the money into units at the latest NAV we have, and the holding is worth units x latest NAV.
   NAV comes from the fund page's live read (SECF, js/27-secfund.js) when it was opened in this visit,
   otherwise from the saved copy (SECF_SNAP, refreshed by tools/fundsnap.mjs).
   Money put in before this version has no units, so it still counts at the amount put in.
   Selling funds stays out of the demo. */
function fundNav(id){
  const live = typeof SECF !== 'undefined' && SECF[id] && !SECF[id].error && !SECF[id].loading ? SECF[id] : null;
  const snap = typeof SECF_SNAP !== 'undefined' ? SECF_SNAP[id] : null;
  for (const s of [live, snap]) if (s && Number(s.nav) > 0 && /^\d{4}-\d{2}-\d{2}/.test(s.navDate || '')) return {nav:Number(s.nav), date:String(s.navDate).slice(0, 10)};
  return null;
}
const fundUnits = (amt, nav) => nav > 0 ? Math.round(amt / nav * 1e4) / 1e4 : 0;
/* worth of a holding {amt, u, ua}: units at today's NAV, plus any money put in before units were kept */
function fundValue(h, nav){
  if (!h || !(h.amt > 0)) return 0;
  if (!(nav > 0) || !(h.u > 0)) return h.amt;
  return Math.round((h.u * nav + Math.max(0, h.amt - (h.ua || 0))) * 100) / 100;
}
const fundNavLine = (id, amt) => { const n = fundNav(id); return n ? t('fn.line', {nav:nf(n.nav, 4), d:fmtD(n.date), u:nf(fundUnits(amt, n.nav), 4)}) : t('fn.none'); };

if (typeof state !== 'undefined' && typeof rerender === 'function' && ['port', 'tx', 'fundbuy'].includes(state.screen)) rerender(true);
