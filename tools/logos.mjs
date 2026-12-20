// Download brand logos once into assets/logos/ (run by hand: node tools/logos.mjs [KEY ...]).
// Source: the "logo image" (P154) of each company's Wikidata item, fetched from Wikimedia Commons as a
// 128 px PNG (never the SVG itself). Writes img/logos/credits.json with the Commons file for each logo.
// The app shows a letter badge for any key without a file. Logos are trademarks of their owners and are
// used only to show which company a row is about.
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('assets/logos');
/* not downloaded here: CBG, OSP, MAJOR, amc-ktb, amc-lh, amc-bcap, amc-one, amc-dao are team-supplied files (see credits.json) */
const UA = {'User-Agent':'trinity-demo-logo-fetch/1.0 (hackathon demo)'};
/* key: Wikidata item, a search phrase, or 'File:<Commons file>' to name the file directly. Stocks use the brand people know; funds use their manager's group. */
const ITEMS = {
  CPALL:'7-Eleven', ADVANC:'Advanced Info Service', OR:'File:PTT Public Company logo.svg', KBANK:'Kasikornbank',
  TRUE:'True Corporation', CRC:'Central Retail Corporation', MINT:'The Pizza Company', M:'MK Restaurants',
  COM7:'Com7',
  'amc-kasikorn':'Kasikornbank', 'amc-scb':'Siam Commercial Bank', 'amc-krungsri':'Bank of Ayudhya',
  'amc-bbl':'Bangkok Bank', 'amc-abrdn':'abrdn'
};
const only = process.argv.slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* Wikimedia limits bursts: wait between calls and back off on 429 */
async function get(u, tries = 4){
  for (let i = 0; i < tries; i++){
    await sleep(4000 * (i + 1));
    const r = await fetch(u, {headers:UA, redirect:'follow'});
    if (r.status !== 429) return r;
  }
  throw new Error('429 after retries ' + u);
}
const J = async u => { const r = await get(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
/* no logo on the Wikidata item: the first Commons file named "<name> logo" */
async function commonsLogo(q){
  const r = await J(`https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=5&format=json&srsearch=${encodeURIComponent(q + ' logo')}`);
  const hit = ((r.query && r.query.search) || []).map(x => x.title.replace(/^File:/, '')).find(t => /logo/i.test(t) && /\.(svg|png)$/i.test(t));
  return hit || null;
}

async function itemOf(q){
  if (/^Q\d+$/.test(q)) return q;
  const r = await J(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=1&search=${encodeURIComponent(q)}`);
  return r.search && r.search[0] ? r.search[0].id : null;
}
async function logoFile(qid){
  const r = await J(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&property=P154&entity=${qid}`);
  const c = (r.claims && r.claims.P154) || [];
  const best = c.find(x => x.rank === 'preferred') || c.find(x => x.rank !== 'deprecated');
  return best ? best.mainsnak.datavalue.value : null;
}

fs.mkdirSync(OUT, {recursive:true});
const credFile = path.join(OUT, 'credits.json');
const credits = fs.existsSync(credFile) ? JSON.parse(fs.readFileSync(credFile, 'utf8')) : {};
for (const [key, q] of Object.entries(ITEMS)){
  if (only.length && !only.includes(key)) continue;
  try {
    const direct = q.startsWith('File:') ? q.slice(5) : null;
    const qid = direct ? null : await itemOf(q); if (!direct && !qid){ console.log(key, 'no Wikidata item for', q); continue; }
    let file = direct || await logoFile(qid), via = direct ? 'named file' : 'wikidata';
    if (!file){ file = await commonsLogo(q); via = 'commons search'; }
    if (!file){ console.log(key, qid, 'no logo found'); continue; }
    const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=128`;
    const r = await get(url);
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\/(png|jpeg)/.test(type)){ console.log(key, 'skip, got', r.status, type); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    const name = /^amc-/.test(key) ? key : 's-' + key;   /* a bare COM7.png is a reserved file name on Windows */
    fs.writeFileSync(path.join(OUT, name + '.png'), buf);
    credits[/^amc-/.test(key) ? key : 's-' + key] = {item:qid, via, file, page:'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file.replace(/ /g, '_'))};
    console.log(key, qid, via, file, buf.length + ' bytes');
  } catch (e){ console.log(key, 'error', e.message); }
}
fs.writeFileSync(credFile, JSON.stringify(credits, null, 1) + '\n');
