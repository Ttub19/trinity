/* Save fund factsheet facts from SEC Open Data (ก.ล.ต.) into data/factsheet.json, for the fund pages.
   Run from the repo root:  node tools/factsheet.mjs
   Reads, for every fund in SEC_PROJ (js/09-data-funds.js): the newest fees, asset mix, dividend policy,
   risk level and the link to the factsheet PDF that SEC keeps.

   Where the SEC key comes from:
   - SEC_API_KEY set in the environment: calls api.sec.or.th directly.
   - otherwise: through the team Worker's /sec route (the key stays a Worker secret).
     Set WORKER_URL and ORIGIN if they differ from the defaults below; ORIGIN must be in the Worker's ALLOWED_ORIGINS.
   The minimum first purchase is not in the SEC API; it is read from the factsheet PDF by hand and kept in
   js/09-data-funds.js (field min, with minAsof). */
import fs from 'fs';

const WORKER = (process.env.WORKER_URL || 'https://trinity-ai.txrxpxn190.workers.dev').replace(/\/+$/, '');
const ORIGIN = process.env.ORIGIN || 'http://localhost:8000';
const KEY = process.env.SEC_API_KEY || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function sec(path, params){
  if (KEY){
    const u = new URL('https://api.sec.or.th' + path);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u, {headers:{'Ocp-Apim-Subscription-Key':KEY, Accept:'application/json'}});
    if (r.status === 204) return {items:[], next_cursor:''};
    if (!r.ok) throw new Error(path + ' ' + r.status);
    return r.json();
  }
  const r = await fetch(WORKER + '/sec', {method:'POST', headers:{'Content-Type':'application/json', Origin:ORIGIN}, body:JSON.stringify({path, params})});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + (j.error || ''));
  return j.data || {items:[], next_cursor:''};
}
/* SEC lists oldest first, 100 rows a page: walk every page */
async function all(path, params){
  const rows = []; let cur = '', n = 0;
  do {
    const d = await sec(path, cur ? {...params, next_cursor:cur} : params);
    rows.push(...(d.items || [])); cur = d.next_cursor || ''; n++;
    await sleep(250);
  } while (cur && n < 40);
  return rows;
}
const newest = rows => { const top = rows.reduce((m, x) => (x.start_date || '') > m ? x.start_date : m, ''); return rows.filter(x => (x.start_date || '') === top); };

const src = fs.readFileSync('js/09-data-funds.js', 'utf8');
const block = src.slice(src.indexOf('const SEC_PROJ'));
const proj = {};
for (const m of block.matchAll(/'([a-z0-9\-]+)':\['(M\d{4}_\d{4})','([^']+)'\]/g)) proj[m[1]] = [m[2], m[3]];
if (!Object.keys(proj).length) { console.error('no SEC_PROJ entries found'); process.exit(1); }

const out = {v:1, source:'SEC Open Data (ก.ล.ต.)', fetchedAt:new Date().toISOString(), funds:{}};
for (const [id, [pid, cls]] of Object.entries(proj)){
  const ofClass = x => !x.fund_class_name || cls === 'main' || x.fund_class_name === cls;
  const f = {proj:pid, cls};
  try {
    const fees = newest((await all('/v2/fund/factsheet/fees', {proj_id:pid})).filter(ofClass));
    const pick = re => fees.find(x => re.test(x.fee_type_desc || ''));
    const mg = pick(/Management Fee/i), tot = pick(/Total Fee/i), front = pick(/Front-end/i), back = pick(/Back-end/i);
    const val = x => x ? {max:x.rate ?? null, actual:x.actual_value ?? null} : null;
    f.fees = {asof:fees[0] ? fees[0].end_date || fees[0].start_date : null, mgmt:val(mg), total:val(tot), front:val(front), back:val(back)};
  } catch (e) { f.feesError = e.message; }
  try {
    const alloc = newest(await all('/v2/fund/factsheet/asset-allocation', {proj_id:pid}));
    f.alloc = {asof:alloc[0] ? alloc[0].end_date || alloc[0].start_date : null,
      items:alloc.sort((a, b) => a.asset_seq - b.asset_seq).map(x => [x.asset_name, x.asset_ratio])};
  } catch (e) { f.allocError = e.message; }
  try {
    const dv = newest((await all('/v2/fund/factsheet/dividend-policy', {proj_id:pid})).filter(ofClass));
    f.dividend = dv[0] ? dv[0].dividend_policy : null;
  } catch (e) { f.dividendError = e.message; }
  try {
    const rs = newest(await all('/v2/fund/factsheet/risk-spectrum', {proj_id:pid}));
    const m = rs[0] && String(rs[0].risk_spectrum || '').match(/RS(\d)/);
    f.risk = m ? Number(m[1]) : null;
  } catch (e) { f.riskError = e.message; }
  try {
    const u = (await all('/v2/fund/factsheet/urls', {proj_id:pid})).filter(ofClass).sort((a, b) => (a.as_of_date || '').localeCompare(b.as_of_date || '')).pop();
    if (u) f.pdf = {url:u.pdf_factsheet, amc:u.amc_url_factsheet, asof:u.as_of_date};
  } catch (e) { f.pdfError = e.message; }
  out.funds[id] = f;
  console.log(id.padEnd(16), pid, 'risk', f.risk, 'total fee', f.fees && f.fees.total && f.fees.total.actual, 'alloc', f.alloc && f.alloc.items.length, 'div', f.dividend, f.pdf ? 'pdf ' + f.pdf.asof : '');
}
const bad = Object.values(out.funds).filter(f => !f.fees && !f.alloc && !f.risk).length;
if (bad > Object.keys(out.funds).length / 2) { console.error('too many funds without data, not saving'); process.exit(1); }
fs.mkdirSync('data', {recursive:true});
fs.writeFileSync('data/factsheet.json', JSON.stringify(out));
console.log('saved data/factsheet.json');
