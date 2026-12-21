/* Real closing-price snapshot (data/eod.csv + data/eod-meta.json) read by js/25-data.js. Run: node tests/realdata.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = c => vm.runInContext('LIVE', c); /* LIVE is a top-level const: not a property of the sandbox */
const {load, check, done} = require('./_load');
const csv = fs.readFileSync(path.join(__dirname, '..', 'data/eod.csv'), 'utf8');
const meta = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/eod-meta.json'), 'utf8'));
const intra = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/intraday.json'), 'utf8'));
const files = (url) => ({ok:true, text:async () => url.includes('eod.csv') ? csv : JSON.stringify(meta), json:async () => url.includes('intraday') ? intra : meta});
const base = ['js/31-i18n.js', 'js/i18n-ai.js', 'js/i18n-screens.js', 'js/02-data-stocks.js', 'js/08-data-market.js', 'js/25-data.js'];
const extra = fetchImpl => ({fetch:fetchImpl, rerender(){}, toast(){}, URLSearchParams, Promise, AbortController, Error, TypeError});

(async () => {
  /* the saved files themselves */
  const head = csv.split('\n')[0].split(',');
  check('CSV has the organizer column layout (date, symbol, prior, close, totalVolume, totalValue)', ['date', 'symbol', 'prior', 'close', 'totalVolume', 'totalValue'].every(k => head.includes(k)));
  check('CSV rows have at least 15 columns (the parser skips shorter rows)', csv.trim().split('\n').slice(1).every(l => l.split(',').length >= 15));
  check('meta: version 1, source and as-of date', meta.v === 1 && meta.source === 'Yahoo Finance' && /^\d{4}-\d{2}-\d{2}$/.test(meta.asof));

  /* public site: loads the real snapshot */
  const c = load(base, extra(async url => files(url)));
  await new Promise(r => setTimeout(r, 50));
  const m = c.state.mdata, cp = L(c).th.CPALL;
  check('public site → real mode', m.mode === 'real' && m.status === 'ok');
  check('CPALL price is the last close in the CSV and marked real', cp.sim === false && cp.date === meta.asof && cp.l > 0);
  check('price label says real close with the date', c.priceNote('CPALL').includes('ราคาปิดจริง'));
  check('not demo data any more', c.isMockData() === false && c.isStockMock('CPALL') === false);
  check('SET index from meta, marked real', L(c).idx.SET.sim === false && L(c).idx.SET.l === meta.idx.SET.l);
  check('US stocks from meta, marked real', L(c).us.NVDA.sim === false && L(c).us.NVDA.p === meta.us.NVDA.p);
  check('gold from the association, marked real', !meta.gold || (L(c).gold.sim === false && L(c).gold.barBuy === meta.gold.barBuy && L(c).gold.barSell === meta.gold.barSell && L(c).gold.t.includes(meta.gold.time)));
  check('realGold refuses a broken gold record', c.realGold({barBuy:59000, barSell:58000, ornTax:58000, ornSell:60000, date:'2026-12-20'}) === null
    && c.realGold({barBuy:59, barSell:59.2, ornTax:58, ornSell:60, date:'2026-12-20'}) === null && c.realGold(null) === null && c.realGold({barBuy:59000, barSell:59200, ornTax:58000, ornSell:60000}) === null);
  check('realGold keeps a good record', c.realGold({barBuy:59000, barSell:59200, ornTax:58000, ornSell:60000, date:'2026-12-20', time:'09:31', no:2}).no === 2);
  check('price history for charts', L(c).hist && L(c).hist.CPALL && L(c).hist.CPALL.length > 200);
  const lastBar = L(c).hist.CPALL[L(c).hist.CPALL.length - 1];
  check('price history keeps open, high and low for candles (low <= open, close <= high)', lastBar.d === meta.asof && lastBar.l <= Math.min(lastBar.o, lastBar.v) && lastBar.h >= Math.max(lastBar.o, lastBar.v));
  /* P/E = real close / earnings per share of the last 4 quarters (meta.eps) */
  const cq = L(c).th.CPALL;
  check('meta has earnings per share for the card stocks', meta.eps && ['CPALL', 'ADVANC', 'KBANK', 'MAJOR'].every(k => meta.eps[k] && meta.eps[k].eps > 0 && /^\d{4}-\d\d-\d\d$/.test(meta.eps[k].to)));
  check('CPALL P/E is close / EPS', cq.eps === meta.eps.CPALL.eps && Math.abs(cq.pe - cq.l / cq.eps) < 0.01 && cq.epsTo === meta.eps.CPALL.to);
  check('no P/E on DR, ETF or REIT rows', Object.values(L(c).th).filter(x => x.k).every(x => x.pe == null));
  {
    const lossMeta = JSON.parse(JSON.stringify(meta)); lossMeta.eps.CPALL.eps = -0.5; lossMeta.eps.MAJOR = {eps:'x', to:'2026-09-30'};
    const d = load(base, extra(async url => ({ok:true, text:async () => url.includes('eod.csv') ? csv : '', json:async () => url.includes('intraday') ? intra : lossMeta})));
    await new Promise(r => setTimeout(r, 50));
    check('a loss has no P/E; a broken EPS is ignored', L(d).th.CPALL.pe === null && L(d).th.MAJOR.eps === undefined);
  }
  {
    /* card helper and the AI's facts (js/10-pieces.js peInfo, js/21-verify.js factsOf) */
    const e = load([...base, 'js/i18n-ux.js', 'js/10-pieces.js', 'js/21-verify.js'], {...extra(async url => files(url)), document:{addEventListener(){}, getElementById:() => null, querySelector:() => null, querySelectorAll:() => [], documentElement:{lang:'th', setAttribute(){}, removeAttribute(){}}, createElement:() => ({})}});
    await new Promise(r => setTimeout(r, 50));
    const ipos = require('vm').runInContext('IPOS', e), p = e.peInfo(ipos.kbank);
    check('peInfo: KBANK P/E and the other banks in the app', p && p.pe === L(e).th.KBANK.pe && ['SCB', 'TISCO', 'BBL', 'KTB'].every(s => p.peers.includes(s)) && !p.peers.includes('KBANK'));
    check('peInfo: sector average is the mean of the peers', Math.abs(p.avg - p.peers.reduce((a, s) => a + L(e).th[s].pe, 0) / p.peers.length) < 0.01);
    check('peInfo: MAJOR has no peers in its sector, so no average', (q => q && q.avg === null)(e.peInfo(ipos.major)));
    const f = e.factsOf(ipos.cpall).map(x => x.text).join('\n');
    check('AI facts carry the P/E, the EPS and the sector average', f.includes('P/E ของ CPALL ราว ' + L(e).th.CPALL.pe.toFixed(1)) && f.includes(String(L(e).th.CPALL.eps)) && f.includes('P/E เฉลี่ยของหุ้นกลุ่มเดียวกัน'));
    /* the [F#] tags are for the number check only: the answer the user reads has no reference numbers */
    check('stripCites removes the tags and the spaces they leave', e.stripCites('P/E ราว 15.3 เท่า [F3]. เฉลี่ย 17.3 เท่า[F4, F5]\nจบ [F1]') === 'P/E ราว 15.3 เท่า. เฉลี่ย 17.3 เท่า\nจบ');
    const cf = e.factsOf(ipos.cpall), pe = cf.find(x => /^P\/E ของ/.test(x.text));
    const ans = `P/E ของ CPALL ราว ${L(e).th.CPALL.pe.toFixed(1)} เท่า [${pe.id}]`;
    const bub = e.bubbleHTML(e.checkedMessage(ans, e.verifyAnswer(ans, {data:cf.map(x => '[' + x.id + '] ' + x.text).join('\n'), question:'P/E', facts:cf, needCite:true})));
    check('checked AI answer: no [F#], no superscript number, sources still listed', !/\[F\d|<sup/.test(bub) && bub.includes('vsrc') && bub.includes('<ul>') && !bub.includes('<ol>'));
    check('an unchecked bubble has no [F#] either', !e.bubbleHTML({role:'assistant', content:'ราว 15.3 เท่า [F1]'}).includes('[F1]'));
  }
  /* DR, ETF and REIT rows: real closes like the stocks, but kept out of the SET100 movers lists */
  const xa = Object.keys(L(c).th).filter(k => L(c).th[k].k);
  check('14 DR / ETF / REIT products, each with a name', xa.length === 14 && xa.every(k => L(c).names[k]));
  check('each one has a real close for the latest day and keeps its kind', xa.every(k => L(c).th[k].sim === false && L(c).th[k].date === meta.asof && L(c).th[k].l > 0 && ['dr', 'etf', 'reit'].includes(L(c).th[k].k)));
  check('AAPL80 close is the CSV close', L(c).th.AAPL80.l === +csv.split('\n').filter(l => l.startsWith(meta.asof + ',AAPL80,'))[0].split(',')[6]);
  check('movers lists have no DR, ETF or REIT', [...L(c).gain, ...L(c).lose, ...L(c).val].every(([s]) => !xa.includes(s)));
  check('no CSV row moves over 30% from its prior close (snapshot.mjs refuses those)', csv.trim().split('\n').slice(1).every(l => { const x = l.split(','), pr = +x[2], cl = +x[6]; return !(pr > 0) || Math.abs(cl / pr - 1) <= 0.3; }));
  check('intraday file is for the latest trading day and is read', intra.date === meta.asof && L(c).intra && L(c).intra.date === meta.asof && L(c).intra.s.CPALL.length > 20);

  /* bad meta values keep their demo numbers (and demo labels) */
  const bad = JSON.parse(JSON.stringify(meta)); bad.idx.SET.l = -1; bad.us.NVDA.p = NaN;
  const b = load(base, extra(async url => ({ok:true, text:async () => url.includes('eod.csv') ? csv : '', json:async () => bad})));
  await new Promise(r => setTimeout(r, 50));
  check('a bad index value is refused (stays demo)', L(b).idx.SET.sim !== false && L(b).idx.SET.l === 1500);
  check('a bad US price is refused (stays demo)', L(b).us.NVDA.sim !== false);

  /* snapshot missing → demo numbers, nothing claims to be real */
  const d = load(base, extra(async () => ({ok:false})));
  await new Promise(r => setTimeout(r, 50));
  check('no snapshot → demo mode', d.state.mdata.mode === 'demo' && d.isStockMock('CPALL') === true);
  done();
})();
