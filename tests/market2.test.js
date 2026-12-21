/* Market page helpers (js/40-market.js): search incl. Thai brand words, dividend yield, "brands you use". */
const {load, check, done} = require('./_load');
const c = load(['js/40-market.js']);
const data = {
  ipos:{cpall:{id:'cpall', ticker:'CPALL', brand:'7-Eleven', name:'บมจ. ซีพี ออลล์'}, or:{id:'or', ticker:'OR', brand:'Café Amazon · PTT Station', name:'บมจ. ปตท. น้ำมัน'}},
  th:{CPALL:{l:50}, OR:{l:12}, PTT:{l:33}, PTTEP:{l:120}, AOT:{l:60}},
  names:{PTT:'ปตท.', PTTEP:'ปตท.สผ.', AOT:'ท่าอากาศยานไทย'},
  us:{AAPL:{n:'Apple'}, TSLA:{n:'Tesla'}}
};
const syms = r => r.map(x => x.sym).join();
check('Thai brand word finds the stock', syms(c.mkFind('เซเว่น', data)) === 'CPALL');
check('brand result opens the Trinity card', c.mkFind('เซเว่น', data)[0].open === 'cpall');
check('brand name finds it', syms(c.mkFind('amazon', data)) === 'OR');
check('ticker finds SET100 names without a card', ['PTT', 'PTTEP'].every(s => syms(c.mkFind('ptt', data)).split(',').includes(s)));
check('brands come before plain SET100 names', c.mkFind('ptt', data)[0].open === 'or');
check('no duplicate when brand and SET list both match', c.mkFind('cpall', data).length === 1);
check('Thai company name in SET100 list', syms(c.mkFind('ท่าอากาศ', data)) === 'AOT');
check('US by company name', syms(c.mkFind('apple', data)) === 'AAPL' && c.mkFind('apple', data)[0].mkt === 'US');
check('US by Thai word', syms(c.mkFind('เทสลา', data)) === 'TSLA');
check('empty query gives nothing', c.mkFind('  ', data).length === 0);
check('max results', c.mkFind('p', data, 2).length === 2);

const ipo = {kv:[['รายได้ปี 68', '1,022,143', 'ล้านบาท'], ['ปันผลปี 68', '1.65', 'บาท']]};
check('dividend yield = DPS / price', Math.abs(c.mkDivYield(ipo, 50) - 3.3) < 1e-9);
check('no dividend row gives null', c.mkDivYield({kv:[['กำไร', '5']]}, 50) === null);
check('zero price gives null', c.mkDivYield(ipo, 0) === null);
check('total dividend in million baht is ignored', c.mkDivYield({kv:[['ปันผลรวมปี 68', '10,700', 'ล้านบาท']]}, 13) === null);
check('half-year payment is ignored', c.mkDivYield({kv:[['ปันผลงวดหลัง', '0.30', 'บาท']]}, 13) === null);
check('proposed full-year dividend counts', Math.abs(c.mkDivYield({kv:[['ปันผล (เสนอ)', '1.11', 'บาท']]}, 11.1) - 10) < 1e-9);
check('missing kv gives null', c.mkDivYield({}, 50) === null);

check('watched + recent, watched first, no repeats', c.mkMyBrands(['a', 'b'], ['b', 'c'], ['x']).join() === 'a,b,c');
check('falls back to popular', c.mkMyBrands([], [], ['x', 'y']).join() === 'x,y');
check('at most 6', c.mkMyBrands(['1', '2', '3', '4', '5', '6', '7'], [], []).length === 6);
const ud = require('vm').runInContext('mkUpDown', c)([1.2, -0.3, 0, 2]);
check('up / down count', ud.up === 2 && ud.down === 1 && ud.flat === 1);
/* topic search: "การเงิน" finds the banks, "เดินทาง" travel stocks */
{
  const td = {
    ipos:{kbank:{id:'kbank', ticker:'KBANK', brand:'K PLUS', name:'บมจ. ธนาคารกสิกรไทย', cat:'life'}, mint:{id:'mint', ticker:'MINT', brand:'The Pizza Company', name:'บมจ. ไมเนอร์', cat:'food'}, cpall:{id:'cpall', ticker:'CPALL', brand:'7-Eleven', name:'บมจ. ซีพี ออลล์', cat:'shop'}},
    th:{KBANK:{sec:'BANK'}, SCB:{sec:'BANK'}, BBL:{sec:'BANK'}, MINT:{sec:'TOURISM'}, AOT:{sec:'TRANS'}, CENTEL:{sec:'TOURISM'}, CPALL:{sec:'COMM'}, CPNREIT:{k:'reit'}, AAPL80:{k:'dr'}, GLD:{k:'etf'}},
    names:{SCB:'SCBX', BBL:'ธนาคารกรุงเทพ', AOT:'ท่าอากาศยานไทย', CENTEL:'โรงแรมเซ็นทารา'},
    us:{AAPL:{n:'Apple'}, TSLA:{n:'Tesla'}}
  };
  const r = q => c.mkFind(q, td).map(x => x.sym);
  check('การเงิน finds every bank, the Trinity card first', r('การเงิน').join() === 'KBANK,SCB,BBL' && c.mkFind('การเงิน', td)[0].open === 'kbank');
  check('ธนาคาร finds banks by topic too (and by name)', ['KBANK', 'SCB', 'BBL'].every(x => r('ธนาคาร').includes(x)));
  check('เดินทาง finds airport, hotel and tourism stocks', ['MINT', 'AOT', 'CENTEL'].every(x => r('เดินทาง').includes(x)) && !r('เดินทาง').includes('SCB'));
  check('the start of a topic word works (เดิน)', r('เดิน').includes('AOT'));
  check('a sentence with a topic word works', r('หุ้นโรงแรม').includes('CENTEL'));
  check('ห้าง finds the shop group cards', r('ห้าง').includes('CPALL'));
  check('ต่างประเทศ finds DR and US stocks', r('ต่างประเทศ').includes('AAPL80') && r('ต่างประเทศ').includes('AAPL'));
  check('ทอง finds the gold ETF, not travel', r('ทอง').join() === 'GLD');
  check('English topic word', r('bank').join() === 'KBANK,SCB,BBL');
  check('one letter is not a topic', c.mkTopics('ก').length === 0);
  check('name matches still come first', c.mkFind('เซเว่น', td)[0].sym === 'CPALL');
}
/* DR / ETF / REIT pages: kinds and the snapshot tool's symbol list */
{
  const fs = require('fs'), path = require('path');
  const m = fs.readFileSync(path.join(__dirname, '..', 'js/08-data-market.js'), 'utf8');
  const block = m.match(/\n  th:\{([\s\S]*?)\n  \}/)[1];
  const TH = [...block.matchAll(/^\s+([A-Z0-9]+):\s*\{l:/gm)].map(x => x[1]);
  check('snapshot.mjs reads the new DR, ETF and REIT symbols', ['AAPL80', 'TENCENT80', 'TDEX', 'GLD', 'CPNREIT', 'DIF'].every(s => TH.includes(s)));
  const d = load(['js/02-data-stocks.js', 'js/08-data-market.js', 'js/40-market.js']);
  check('MK_XA kinds', require('vm').runInContext('MK_XA', d).join() === 'dr,etf,reit');
  check('6 DR, 3 ETF, 5 REIT', d.mkXaSyms('dr').length === 6 && d.mkXaSyms('etf').length === 3 && d.mkXaSyms('reit').length === 5);
  check('brand words find them: แอปเปิล finds AAPL80, เซ็นทรัล finds CPNREIT', (() => {
    const L = require('vm').runInContext('LIVE', d), dd = {ipos:{}, th:L.th, names:L.names, us:{}};
    return d.mkFind('แอปเปิล', dd).some(r => r.sym === 'AAPL80') && d.mkFind('เซ็นทรัล', dd).some(r => r.sym === 'CPNREIT');
  })());
}
done();
