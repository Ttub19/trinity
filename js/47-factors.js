/* ================= what Thai investors weigh before buying a stock =================
   A SET survey lists 9 factors. Price vs value, statements, price swings, dividends, sector and the chart were already
   on the card. This file adds the rest: which SET indexes a stock is in, who runs the company, and the economic and
   political factors that usually move its sector.
   Index members and boards were copied from set.or.th on 22 Dec 2569 (CE 2026). Recheck them when SET rebalances
   its indexes (every 6 months) or a company changes its board. */
const FX_ASOF = '22 ธ.ค. 2569';
const FX_INDEX_URL = 'https://www.set.or.th/th/market/index/{i}/overview';
const FX_BOARD_URL = 'https://www.set.or.th/th/market/product/stock/quote/{tk}/company-profile/board-of-directors';
/* the indexes we show, smallest set first */
const FX_INDEXES = ['SET50', 'SET100', 'SETHD'];
const IN_INDEX = {
  CPALL:['SET50', 'SET100'], ADVANC:['SET50', 'SET100'], CBG:['SET100'], OR:['SET50', 'SET100'],
  KBANK:['SET50', 'SET100', 'SETHD'], TRUE:['SET50', 'SET100'], CRC:['SET50', 'SET100'], MINT:['SET50', 'SET100'],
  M:['SET100', 'SETHD'], OSP:['SET50', 'SET100'], COM7:['SET50', 'SET100'], MAJOR:[]
};
/* chair, top executive (ceo: '' when SET lists none), directors listed, independent directors among them */
const BOARD = {
  cpall:{chair:'นาย สุภกิต เจียรวนนท์', ceo:'นาย ยุทธศักดิ์ ภูมิสุรกุล', n:17, ind:6},
  advanc:{chair:'นาย กานต์ ตระกูลฮุน', ceo:'นาย ปรัธนา ลีลพนัง', n:14, ind:5},
  cbg:{chair:'นางสาว ณัฐชไม ถนอมบูรณ์เจริญ', ceo:'นาย เสถียร เสถียรธรรมะ', n:14, ind:7},
  or:{chair:'นาย สมชัย เลิศสุทธิวงค์', ceo:'หม่อมหลวง ปีกทอง ทองใหญ่', n:13, ind:9},
  kbank:{chair:'นาง กอบกาญจน์ วัฒนวรางกูร', ceo:'นางสาว ขัตติยา อินทรวิชัย', n:15, ind:10},
  true:{chair:'นาย ศุภชัย เจียรวนนท์', ceo:'นาย ซิกเว่ เบรกเก้', n:11, ind:4},
  crc:{chair:'นาย ประสาร ไตรรัตน์วรกุล', ceo:'นาย สุทธิสาร จิราธิวัฒน์', n:16, ind:6},
  mint:{chair:'นาย วิลเลียม เอ็ลล์วู๊ด ไฮเน็ค', ceo:'นาย เอ็มมานูเอล จู๊ด ดิลิปรัจ ราชากาเรีย', n:9, ind:4},
  m:{chair:'นาย ฤทธิ์ ธีระโกเมน', ceo:'นาย ฤทธิ์ ธีระโกเมน', n:13, ind:7},
  osp:{chair:'นาย สมประสงค์ บุญยะชัย', ceo:'นางสาว มุกดา ไพรัชเวทย์', n:16, ind:7},
  com7:{chair:'นาย ศิริพงษ์ สมบัติศิริ', ceo:'นาย ณรงค์ ศรีวรรณวิทย์', n:9, ind:3},
  major:{chair:'นาย ไกรทิพย์ ไกรฤกษ์', ceo:'', n:10, ind:6}
};
/* the card's Thai sector to the key of its economy factors (fx.<key>.0-2 in i18n-screens.js) */
const FX_SECTOR = {'พาณิชย์':'shop', 'สื่อสาร':'comm', 'อาหารและเครื่องดื่ม':'food', 'พลังงาน':'energy', 'ธนาคาร':'bank', 'ท่องเที่ยวและอาหาร':'travel', 'บันเทิง':'ent'};

const indexesOf = ticker => IN_INDEX[ticker] || [];
/* small chips under the stock name; '' when the stock is in none of them */
function indexChips(ipo){
  const list = indexesOf(ipo.ticker);
  if (!list.length) return '';
  return `<div class="fxidx" aria-label="${t('fx.idxAria')}">${list.map(i => `<span class="chip c-info">${i}</span>`).join('')}</div>`;
}
/* rule checks on the board: independent directors at least 1 in 3 and at least 3 people (SEC rule for listed
   companies), and the chair is not also the top executive (SET good-governance code) */
function boardChecks(b){
  if (!b) return [];
  return [
    {key:'ind', ok:b.ind * 3 >= b.n && b.ind >= 3},
    {key:'split', ok:!(b.ceo && b.ceo === b.chair)}
  ];
}
function boardCard(ipo){
  const b = BOARD[ipo.id], list = indexesOf(ipo.ticker);
  const idx = `<div class="card fxcard"><h3>${t('fx.idxH')}</h3>
    ${list.length ? `<ul class="fxlist">${FX_INDEXES.filter(i => list.includes(i)).map(i => `<li><span class="chip c-info">${i}</span><span>${t('fx.idx.' + i)}</span></li>`).join('')}</ul>` : `<p class="small" style="margin:0">${t('fx.idxNone')}</p>`}
    <p class="small muted" style="margin:8px 0 0">${t('fx.idxWhy')}</p>
    <p class="small muted" style="margin:6px 0 0">${t('fx.asof', {d:FX_ASOF})} · ${t('hd.src')} <a href="${FX_INDEX_URL.replace('{i}', (list[0] || 'SET100').toLowerCase())}" target="_blank" rel="noopener">SET</a></p></div>`;
  if (!b) return idx + `<div class="card"><p class="small" style="margin:0">${t('fx.boardNone')}</p></div>`;
  const checks = boardChecks(b);
  return idx + `<div class="card fxcard"><h3>${t('fx.boardH')}</h3>
    <div class="metric"><span>${t('fx.chair')}</span><b>${esc(b.chair)}</b></div>
    <div class="metric"><span>${t('fx.ceo')}</span><b>${b.ceo ? esc(b.ceo) : t('fx.ceoNone')}</b></div>
    <div class="metric"><span>${t('fx.ind')}</span><b class="num">${t('fx.indOf', {i:b.ind, n:b.n})}</b></div>
    <ul class="results fxchecks">${checks.map(c => `<li class="r-${c.ok ? 'ok' : 'warn'}"><i aria-hidden="true">${c.ok ? '✓' : '!'}</i><span><span class="sr-only">${c.ok ? t('chk.pass') : t('chk.warn')}: </span>${t('fx.' + c.key + (c.ok ? 'Ok' : 'Warn'))}</span></li>`).join('')}</ul>
    <p class="small muted" style="margin:8px 0 0">${t('fx.boardRule')}</p>
    <p class="small muted" style="margin:6px 0 0">${t('fx.asof', {d:FX_ASOF})} · ${t('hd.src')} <a href="${FX_BOARD_URL.replace('{tk}', ipo.ticker)}" target="_blank" rel="noopener">${t('fx.boardSrc', {tk:ipo.ticker})}</a></p></div>`;
}
/* economy and politics: 3 things that usually move this sector, plus one that moves every Thai stock */
function macroCard(ipo){
  const k = FX_SECTOR[ipo.sector];
  if (!k) return '';
  return `<div class="card fxcard"><p class="small muted" style="margin:0 0 8px">${t('fx.macroSub', {s:esc(dl(ipo.sector))})}</p>
    <ul class="list">${[0, 1, 2].map(i => `<li>${t(`fx.${k}.${i}`)}</li>`).join('')}<li>${t('fx.all')}</li></ul>
    <p class="small muted" style="margin:8px 0 0">${t('fx.macroNote')}</p></div>`;
}
