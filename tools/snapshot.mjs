// Real closing prices for the demo, fetched once (the day before a presentation) and saved into the repo.
// Run from the repo root after the SET closes (16:30 Bangkok):   node tools/snapshot.mjs
// Writes:
//   data/eod.csv        daily prices of every Thai stock in js/08-data-market.js (LIVE.th), about 2 years,
//                       in the same columns as the organizer's SETSMART CSV, so js/25-data.js reads both the same way
//   data/eod-meta.json  latest SET indexes, US stocks and US indexes, plus the source and the fetch time,
//                       and the Thai gold price announced by the Gold Traders Association (tools/gold-gta.mjs)
//   data/intraday.json  5-minute prices of every Thai stock for the latest trading day (the chart's "1 day" view)
// Gold only (prices on the association page change during the day; stock prices do not need a refetch):
//   node tools/snapshot.mjs --gold-only
// Earnings per share only (Yahoo key statistics, for the P/E the app shows):
//   node tools/snapshot.mjs --eps-only
// Intraday only, for the trading day already in data/eod-meta.json:
//   node tools/snapshot.mjs --intraday-only
// Source: Yahoo Finance chart data (delayed, end of day). Thai trading value is estimated as close x volume.
// P/E and dividend yield are not in this source: those columns stay empty and the app shows "–" for them.
import fs from 'node:fs';
import path from 'node:path';
import {fetchGta} from './gold-gta.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const market = fs.readFileSync(path.join(ROOT, 'js/08-data-market.js'), 'utf8');
const block = name => { const m = market.match(new RegExp('\\n  ' + name + ':\\{([\\s\\S]*?)\\n  \\}')); if (!m) throw new Error('LIVE.' + name + ' not found'); return m[1]; };
const TH = [...block('th').matchAll(/^\s+([A-Z0-9]+):\s*\{l:/gm)].map(m => m[1]);
/* Thai stocks only, not DR / ETF / REIT rows (k:'...'): they have no earnings per share */
const TH_STOCKS = [...block('th').matchAll(/^\s+([A-Z0-9]+):\s*\{l:(.*)$/gm)].filter(m => !/\bk:'/.test(m[2])).map(m => m[1]);
const US = [...block('us').matchAll(/^\s+([A-Z0-9.]+):\s*\{n:/gm)].map(m => m[1]);
const TH_IDX = {SET:'^SET.BK', SET50:'^SET50.BK', SET100:'^SET100.BK', SETHD:'^SETHD.BK', SETESG:'^SETESG.BK', mai:'^MAI.BK'};
const US_IDX = {'S&P 500':'^GSPC', 'Nasdaq':'^IXIC', 'Dow Jones':'^DJI'};

const bkk = ts => new Date((ts + 7 * 3600) * 1000).toISOString().slice(0, 10);
async function chart(sym, range){
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=1d`;
  for (let tries = 0; tries < 3; tries++){
    const res = await fetch(url, {headers:{'User-Agent':'Mozilla/5.0 (trinity-demo snapshot)'}});
    if (res.ok){
      const d = await res.json(), r = d.chart && d.chart.result && d.chart.result[0];
      if (r) return r;
      throw new Error(sym + ': ' + JSON.stringify(d.chart && d.chart.error));
    }
    await new Promise(ok => setTimeout(ok, 1500 * (tries + 1)));
  }
  throw new Error(sym + ': HTTP error');
}
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/* 5-minute prices of one Bangkok trading day (Yahoo keeps them for a few weeks). Each point is ['HH:MM', price]. */
const INTRA_PATH = path.join(ROOT, 'data/intraday.json');
async function intraday(date){
  const s = {};
  for (const tk of TH){
    try {
      const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${tk}.BK?range=1mo&interval=5m`, {headers:{'User-Agent':'Mozilla/5.0 (trinity-demo snapshot)'}});
      const x = r.ok ? (await r.json()).chart.result[0] : null; if (!x) throw new Error('HTTP ' + r.status);
      const q = x.indicators.quote[0], pts = [];
      x.timestamp.forEach((ts, i) => { const iso = new Date((ts + 7 * 3600) * 1000).toISOString(); if (iso.slice(0, 10) === date && q.close[i] > 0) pts.push([iso.slice(11, 16), round(q.close[i])]); });
      if (pts.length >= 2) s[tk] = pts; else console.warn(`${tk}: no 5-minute prices for ${date}`);
    } catch(e){ console.warn(`${tk}: intraday not read (${e.message})`); }
  }
  if (!Object.keys(s).length) throw new Error('no intraday prices for ' + date);
  fs.writeFileSync(INTRA_PATH, JSON.stringify({v:1, source:'Yahoo Finance', date, step:5, s}) + '\n');
  console.log(`Saved data/intraday.json (${Object.keys(s).length} stocks, ${date})`);
}

/* Earnings per share over the last 4 quarters (Yahoo key statistics), for P/E = close / EPS in the app.
   Yahoo wants a cookie and a crumb for this. Returns {SYM:{eps, to}}, to = last day of the latest quarter. */
async function fetchEps(){
  const ua = {'User-Agent':'Mozilla/5.0 (trinity-demo snapshot)'};
  const r0 = await fetch('https://fc.yahoo.com', {headers:ua, redirect:'manual'});
  const cookie = (r0.headers.getSetCookie ? r0.headers.getSetCookie() : [r0.headers.get('set-cookie') || '']).map(c => c.split(';')[0]).join('; ');
  const crumb = await (await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {headers:{...ua, Cookie:cookie}})).text();
  if (!cookie || !crumb || crumb.length > 40) throw new Error('no Yahoo crumb');
  const out = {};
  for (const tk of TH_STOCKS){
    try {
      const r = await fetch(`https://query2.finance.yahoo.com/v10/finance/quoteSummary/${tk}.BK?modules=defaultKeyStatistics&crumb=${encodeURIComponent(crumb)}`, {headers:{...ua, Cookie:cookie}});
      const k = r.ok ? (await r.json()).quoteSummary.result[0].defaultKeyStatistics : null;
      const eps = k && k.trailingEps && k.trailingEps.raw, to = k && k.mostRecentQuarter && k.mostRecentQuarter.fmt;
      if (typeof eps === 'number' && Number.isFinite(eps) && /^\d{4}-\d\d-\d\d$/.test(to || '')) out[tk] = {eps:round(eps), to};
      else console.warn(`${tk}: no earnings per share`);
    } catch(e){ console.warn(`${tk}: earnings per share not read (${e.message})`); }
  }
  if (!Object.keys(out).length) throw new Error('no earnings per share at all');
  return out;
}

const META_PATH = path.join(ROOT, 'data/eod-meta.json');
const oldMeta = (() => { try { return JSON.parse(fs.readFileSync(META_PATH, 'utf8')); } catch(e){ return null; } })();
if (process.argv.includes('--intraday-only')){
  if (!oldMeta || !oldMeta.asof){ console.error('No data/eod-meta.json yet: run the full snapshot first.'); process.exit(1); }
  await intraday(oldMeta.asof); process.exit(0);
}
if (process.argv.includes('--eps-only')){
  if (!oldMeta){ console.error('No data/eod-meta.json yet: run the full snapshot first.'); process.exit(1); }
  oldMeta.eps = await fetchEps();
  fs.writeFileSync(META_PATH, JSON.stringify(oldMeta, null, 1) + '\n');
  console.log(`Saved earnings per share of ${Object.keys(oldMeta.eps).length} stocks into data/eod-meta.json`);
  process.exit(0);
}
const goldLine = g => `Gold (สมาคมค้าทองคำ ${g.date} ${g.time}, ครั้งที่ ${g.no}): buy ${g.barBuy}, sell ${g.barSell}`;
if (process.argv.includes('--gold-only')){
  if (!oldMeta){ console.error('No data/eod-meta.json yet: run the full snapshot first.'); process.exit(1); }
  oldMeta.gold = await fetchGta();
  fs.writeFileSync(META_PATH, JSON.stringify(oldMeta, null, 1) + '\n');
  console.log('Saved ' + goldLine(oldMeta.gold) + ' into data/eod-meta.json');
  process.exit(0);
}

const HEAD = 'date,symbol,prior,open,high,low,close,average,aomVolume,aomValue,trVolume,trValue,totalVolume,totalValue,pe,pbv,bvps,dividendYield,marketCap,volumeTurnover,adjPrior,adjOpen,adjHigh,adjLow,adjClose,adjTotalVolume';
const lines = [HEAD], problems = [];
let latest = '';
for (const tk of TH){
  const r = await chart(tk + '.BK', '2y');
  const q = r.indicators.quote[0];
  let prior = null, n = 0;
  r.timestamp.forEach((ts, i) => {
    const r2 = x => x > 0 ? round(x) : x, c = r2(q.close[i]), v = q.volume[i];
    if (!(c > 0)) return;
    if (prior && v > 0 && Math.abs(c / prior - 1) > 0.3) problems.push(`${tk} ${bkk(ts)} moved ${round((c / prior - 1) * 100)}% (over SET's 30% limit)`);
    if (prior && v > 0){
      const row = [bkk(ts), tk, prior, r2(q.open[i]), r2(q.high[i]), r2(q.low[i]), c, '', v, round(v * c), 0, 0, v, round(v * c), '', '', '', '', '', '', prior, r2(q.open[i]), r2(q.high[i]), r2(q.low[i]), c, v];
      lines.push(row.map(x => x === null || x === undefined ? '' : x).join(','));
      n++; if (bkk(ts) > latest) latest = bkk(ts);
    }
    /* a day with no trades is not a close: Yahoo sometimes has one on a Thai holiday with a wrong price (DIF, TFFIF 23 Oct 2025) */
    if (v > 0 || !prior) prior = c;
  });
  console.log(`${tk.padEnd(7)} ${n} days`);
  if (n < 20) problems.push(tk + ': fewer than 20 trading days');
}
const ageDays = (Date.now() - Date.parse(latest + 'T00:00:00+07:00')) / 864e5;
if (!latest || ageDays > 7) problems.push('latest Thai trading day is ' + latest + ' (more than 7 days old)');

/* latest value and previous close of indexes and US stocks (range=1d: chartPreviousClose is the day before) */
async function last(sym){
  const m = (await chart(sym, '1d')).meta;
  if (!(m.regularMarketPrice > 0) || !(m.chartPreviousClose > 0)) throw new Error(sym + ': no price');
  return {p:m.regularMarketPrice, prev:m.chartPreviousClose, h:m.regularMarketDayHigh, lo:m.regularMarketDayLow, date:bkk(m.regularMarketTime)};
}
const meta = {v:1, source:'Yahoo Finance', fetchedAt:new Date().toISOString(), asof:latest, valueApprox:true, idx:{}, us:{}, usIdx:{}, usAsof:''};
for (const [k, sym] of Object.entries(TH_IDX)){
  const x = await last(sym);
  meta.idx[k] = {l:round(x.p), c:round(x.p - x.prev), p:round((x.p / x.prev - 1) * 100), h:round(x.h), lo:round(x.lo), date:x.date};
}
for (const sym of US){ const x = await last(sym); meta.us[sym] = {p:round(x.p), prev:round(x.prev), date:x.date}; if (x.date > meta.usAsof) meta.usAsof = x.date; }
for (const [k, sym] of Object.entries(US_IDX)){ const x = await last(sym); meta.usIdx[k] = {p:round(x.p), prev:round(x.prev), date:x.date}; }
/* earnings per share is extra too: if Yahoo refuses, keep the previous figures */
try { meta.eps = await fetchEps(); console.log(`Earnings per share: ${Object.keys(meta.eps).length} stocks`); }
catch(e){ console.warn('Earnings per share not updated: ' + e.message); if (oldMeta && oldMeta.eps) meta.eps = oldMeta.eps; }
/* gold is extra: if the association page cannot be read, keep the previous gold price (or none) and still save the stocks */
try { meta.gold = await fetchGta(); console.log(goldLine(meta.gold)); }
catch(e){ console.warn('Gold not updated: ' + e.message); if (oldMeta && oldMeta.gold){ meta.gold = oldMeta.gold; console.warn('Keeping the previous gold price from ' + oldMeta.gold.date); } }

if (problems.length){ console.error('\nNot saved. Problems:\n- ' + problems.join('\n- ')); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'data'), {recursive:true});
fs.writeFileSync(path.join(ROOT, 'data/eod.csv'), lines.join('\n') + '\n');
fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 1) + '\n');
/* intraday is extra: if it cannot be read, the chart simply has no "1 day" view */
try { await intraday(latest); } catch(e){ console.warn('Intraday not updated: ' + e.message); }
console.log(`\nSaved data/eod.csv (${lines.length - 1} rows, Thai prices as of ${latest}) and data/eod-meta.json (US as of ${meta.usAsof}).`);
