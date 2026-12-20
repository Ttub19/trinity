/* Refresh the saved copy of SEC (ก.ล.ต.) fund figures in js/27-secfund-snap.js: latest NAV and its date, the NAV series,
   risk level and 1-year figures for every fund in SEC_PROJ (js/09-data-funds.js).
   The app values the funds in "my assets" with this NAV, and the fund pages use it when the Worker cannot be reached.
   Run from the repo root (with the snapshot, the day before a presentation):   node tools/fundsnap.mjs
   It asks the team Worker's /fund route (the SEC key stays a Worker secret). Set WORKER_URL and ORIGIN if they differ;
   ORIGIN must be in the Worker's ALLOWED_ORIGINS. A fund that fails keeps its previous saved figures. */
import fs from 'node:fs';
const WORKER = (process.env.WORKER_URL || 'https://trinity-ai.txrxpxn190.workers.dev').replace(/\/+$/, '');
const ORIGIN = process.env.ORIGIN || 'http://localhost:8000';
const FILE = 'js/27-secfund-snap.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const src = fs.readFileSync('js/09-data-funds.js', 'utf8');
const proj = {};
for (const m of src.slice(src.indexOf('const SEC_PROJ')).matchAll(/'([a-z0-9\-]+)':\['(M\d{4}_\d{4})','([^']+)'\]/g)) proj[m[1]] = [m[2], m[3]];
if (!Object.keys(proj).length){ console.error('no SEC_PROJ entries found'); process.exit(1); }

const oldText = fs.readFileSync(FILE, 'utf8');
const oldSnap = JSON.parse(oldText.match(/const SECF_SNAP = (\{[\s\S]*\});\s*$/m)[1]);

async function fund(pid, cls){
  let d = null;
  for (let i = 0; i < 6; i++){
    const r = await fetch(WORKER + '/fund', {method:'POST', headers:{'Content-Type':'application/json', Origin:ORIGIN}, body:JSON.stringify({proj:pid, cls})});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    d = await r.json();
    if (!d.navPending) break;
    await sleep(1200);   /* long NAV history: the Worker reads it over a few calls */
  }
  if (!(Number(d.nav) > 0) || !/^\d{4}-\d{2}-\d{2}/.test(d.navDate || '')) throw new Error('no NAV in the reply');
  return d;
}

const out = {}; let ok = 0;
for (const [id, [pid, cls]] of Object.entries(proj)){
  try {
    out[id] = await fund(pid, cls); ok++;
    console.log(id.padEnd(16), 'NAV', out[id].nav, 'on', out[id].navDate);
  } catch(e){
    console.warn(id.padEnd(16), 'kept old figures:', e.message);
    if (oldSnap[id]) out[id] = oldSnap[id];
  }
  await sleep(1100);   /* the Worker allows 60 /fund calls a minute */
}
if (ok < Object.keys(proj).length / 2){ console.error(`only ${ok} funds read, not saving`); process.exit(1); }
const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const head = `/* Backup copy of the SEC Open Data (ก.ล.ต.) fund figures, read through the team Worker on ${today} by tools/fundsnap.mjs.
   The fund pages show it when the Worker or SEC cannot be reached, with a note giving this date.
   "My assets" values the funds with its latest NAV (js/43-fundnav.js). Refresh: node tools/fundsnap.mjs */
const SECF_SNAP_AT = '${today}';
const SECF_SNAP = ${JSON.stringify(out)};
`;
fs.writeFileSync(FILE, head);
console.log(`\nSaved ${FILE}: ${ok} of ${Object.keys(proj).length} funds refreshed.`);
