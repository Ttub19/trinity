/* ================= market data baseline (demo mock) =================
   Public demo uses clearly fictional round numbers labeled "ข้อมูลจำลองสำหรับเดโม".
   On localhost with local-data/SET100_EOD_2024-12-02_2026-11-30.csv, js/25-data.js loads
   the organizer's SETSMART dataset for internal team testing only. */
const LIVE = {
  asof:'ข้อมูลจำลองสำหรับเดโม',
  idx:{
    SET:   {l:1500, c:15,  p:1,  h:1510, lo:1490, v:50000},
    SET50: {l:1000, c:10,  p:1,  h:1010, lo:990,  v:40000},
    SET100:{l:2000, c:20,  p:1,  h:2020, lo:1980, v:45000},
    SETHD: {l:1500, c:-15, p:-1, h:1515, lo:1485, v:10000},
    SETESG:{l:1000, c:10,  p:1,  h:1010, lo:990,  v:35000},
    mai:   {l:200,  c:2,   p:1,  h:202,  lo:198,  v:500}
  },
  th:{
    ADVANC:{l:200, c:2,     p:1,  v:2000, dy:3, pe:15, sec:'ICT',     sim:true},
    BDMS:  {l:25,  c:-0.5,  p:-2, v:1000, dy:3, pe:15, sec:'HELTH',   sim:true},
    CBG:   {l:50,  c:1,     p:2,  v:500,  dy:3, pe:15, sec:'FOOD',    sim:true},
    COM7:  {l:25,  c:0.5,   p:2,  v:250,  dy:3, pe:15, sec:'COMM',    sim:true},
    CPALL: {l:50,  c:1,     p:2,  v:1500, dy:3, pe:15, sec:'COMM',    sim:true},
    CRC:   {l:25,  c:0.25,  p:1,  v:500,  dy:3, pe:15, sec:'COMM',    sim:true},
    GULF:  {l:50,  c:1,     p:2,  v:2000, dy:3, pe:15, sec:'ENERG',   sim:true},
    KBANK: {l:100, c:1,     p:1,  v:1000, dy:3, pe:15, sec:'BANK',    sim:true},
    M:     {l:25,  c:0,     p:0,  v:100,  dy:3, pe:15, sec:'FOOD',    sim:true},
    MINT:  {l:25,  c:0.5,   p:2,  v:500,  dy:3, pe:15, sec:'TOURISM', sim:true},
    OR:    {l:10,  c:0.1,   p:1,  v:250,  dy:3, pe:15, sec:'ENERG',   sim:true},
    OSP:   {l:25,  c:-0.25, p:-1, v:250,  dy:3, pe:15, sec:'FOOD',    sim:true},
    PTT:   {l:50,  c:-0.5,  p:-1, v:2500, dy:3, pe:15, sec:'ENERG',   sim:true},
    SCB:   {l:100, c:1,     p:1,  v:1000, dy:3, pe:15, sec:'BANK',    sim:true},
    TISCO: {l:100, c:0,     p:0,  v:250,  dy:3, pe:15, sec:'BANK',    sim:true},
    TRUE:  {l:10,  c:-0.2,  p:-2, v:1000, dy:3, pe:15, sec:'ICT',     sim:true},
    MAJOR: {l:10,  c:0.2,   p:2,  v:100,  dy:3, pe:15, sec:'MEDIA',   sim:true},
    /* no Trinity card: here so a topic search (js/40-market.js MK_TOPICS) finds banks, travel and hospitals */
    BBL:   {l:100, c:0,     p:0,  v:500,  dy:3, pe:15, sec:'BANK',    sim:true},
    KTB:   {l:20,  c:0,     p:0,  v:500,  dy:3, pe:15, sec:'BANK',    sim:true},
    AOT:   {l:50,  c:0,     p:0,  v:1000, dy:3, pe:15, sec:'TRANS',   sim:true},
    BA:    {l:20,  c:0,     p:0,  v:100,  dy:3, pe:15, sec:'TRANS',   sim:true},
    CENTEL:{l:30,  c:0,     p:0,  v:100,  dy:3, pe:15, sec:'TOURISM', sim:true},
    ERW:   {l:5,   c:0,     p:0,  v:100,  dy:3, pe:15, sec:'TOURISM', sim:true},
    BH:    {l:200, c:0,     p:0,  v:500,  dy:3, pe:15, sec:'HELTH',   sim:true},
    /* other listed products on the SET, k = kind: dr (foreign stock receipt), etf, reit (REIT or infrastructure fund).
       They are not SET100 stocks: js/25-data.js leaves them out of the movers lists. */
    AAPL80:   {l:10, c:0, p:0, v:10, k:'dr',   sim:true},
    NVDA80:   {l:20, c:0, p:0, v:10, k:'dr',   sim:true},
    MSFT80:   {l:10, c:0, p:0, v:10, k:'dr',   sim:true},
    TSLA80:   {l:5,  c:0, p:0, v:10, k:'dr',   sim:true},
    TENCENT80:{l:10, c:0, p:0, v:10, k:'dr',   sim:true},
    XIAOMI80: {l:10, c:0, p:0, v:10, k:'dr',   sim:true},
    TDEX:     {l:10, c:0, p:0, v:10, k:'etf',  sim:true},
    BSET100:  {l:10, c:0, p:0, v:10, k:'etf',  sim:true},
    GLD:      {l:5,  c:0, p:0, v:10, k:'etf',  sim:true},
    CPNREIT:  {l:10, c:0, p:0, v:10, k:'reit', sim:true},
    IMPACT:   {l:10, c:0, p:0, v:10, k:'reit', sim:true},
    WHART:    {l:10, c:0, p:0, v:10, k:'reit', sim:true},
    DIF:      {l:10, c:0, p:0, v:10, k:'reit', sim:true},
    TFFIF:    {l:5,  c:0, p:0, v:10, k:'reit', sim:true}
  },
  names:{SCB:'SCBX · ธนาคารไทยพาณิชย์', TISCO:'ทิสโก้ไฟแนนเชียล', GULF:'กัลฟ์ ดีเวลลอปเมนท์', PTT:'ปตท.', BDMS:'กรุงเทพดุสิตเวชการ', AMATA:'อมตะ คอร์ปอเรชั่น', WHA:'ดับบลิวเอชเอ คอร์ปอเรชั่น', BA:'บางกอกแอร์เวย์ส', WHAUP:'ดับบลิวเอชเอ ยูทิลิตี้ส์', DELTA:'เดลต้า อีเลคโทรนิคส์', RCL:'รีเจียนอล คอนเทนเนอร์ ไลน์ส', TLI:'ไทยประกันชีวิต', QH:'ควอลิตี้เฮ้าส์', PTTEP:'ปตท.สผ.', KCE:'เคซีอี อีเลคโทรนิคส์', BBL:'ธนาคารกรุงเทพ', KTB:'ธนาคารกรุงไทย', AOT:'ท่าอากาศยานไทย (สนามบิน)',
    CENTEL:'โรงแรมเซ็นทารา และร้านอาหาร', ERW:'ดิ เอราวัณ กรุ๊ป (โรงแรม)', BH:'โรงพยาบาลบำรุงราษฎร์',
    AAPL80:'DR ของ Apple (สหรัฐฯ)', NVDA80:'DR ของ NVIDIA (สหรัฐฯ)', MSFT80:'DR ของ Microsoft (สหรัฐฯ)', TSLA80:'DR ของ Tesla (สหรัฐฯ)',
    TENCENT80:'DR ของ Tencent (ฮ่องกง)', XIAOMI80:'DR ของ Xiaomi (ฮ่องกง)',
    TDEX:'ETF ตามดัชนี SET50', BSET100:'ETF ตามดัชนี SET100', GLD:'ETF ตามราคาทองคำ',
    CPNREIT:'REIT ศูนย์การค้า Central', IMPACT:'REIT อิมแพ็ค เมืองทองธานี', WHART:'REIT คลังสินค้า WHA',
    DIF:'กองทุนโครงสร้างพื้นฐาน เสาสัญญาณมือถือ', TFFIF:'กองทุนอนาคตไทย (ทางด่วน)'},
  gain:[['AMATA',25,2],['WHA',10,2],['BA',20,2],['WHAUP',10,1],['DELTA',100,1]],
  lose:[['RCL',50,-2],['PTT',50,-1],['TLI',10,-2],['QH',10,-1],['PTTEP',100,-1]],
  val:[['PTT',50,-1,2500],['ADVANC',200,1,2000],['GULF',50,2,2000],['CPALL',50,2,1500],['DELTA',100,1,1000]],
  gold:{t:'ข้อมูลจำลองสำหรับเดโม', no:1, barBuy:50000, barSell:50100, barChgDay:-100, barChgLast:-100, ornSell:50600, ornTax:49000, sim:true},
  bondAsof:'ข้อมูลจำลองสำหรับเดโม',
  curve:[['3 เดือน',1.00],['1 ปี',1.25],['2 ปี',1.50],['3 ปี',1.75],['5 ปี',2.00],['10 ปี',2.25],['15 ปี',2.50],['20 ปี',2.75],['30 ปี',3.00]],
  bonds:[['T-BILL3M','ตั๋วเงินคลัง 3 เดือน','0.25',1.00,-1.00],['T-BILL1Y','ตั๋วเงินคลัง 1 ปี','1.0',1.25,-1.00],['LB28DA','พันธบัตร ธ.ค. 2571','2.0',1.50,-2.00],['LB303A','พันธบัตร มี.ค. 2573','3.0',1.75,-2.00],['LB31DA','พันธบัตร ธ.ค. 2574','5.0',2.00,-2.00],['LB365A','พันธบัตร พ.ค. 2579','10.0',2.25,-3.00]],
  us:{
    NVDA: {n:'NVIDIA', p:98,  prev:100},
    AAPL: {n:'Apple', p:204, prev:200},
    MSFT: {n:'Microsoft', p:505, prev:500},
    TSLA: {n:'Tesla', p:255, prev:250},
    GOOGL:{n:'Alphabet (Google)', p:202, prev:200},
    AMZN: {n:'Amazon', p:204, prev:200},
    META: {n:'Meta (Facebook · Instagram)', p:510, prev:500}
  },
  usIdx:{'S&P 500':{p:5050, prev:5000}, 'Nasdaq':{p:20200, prev:20000}, 'Dow Jones':{p:40400, prev:40000}},
  usAsof:'ข้อมูลจำลองสำหรับเดโม'
};
Object.values(LIVE.us).concat(Object.values(LIVE.usIdx)).forEach(u => { u.c = u.p - u.prev; u.pc = (u.p / u.prev - 1) * 100; });
Object.values(IPOS).forEach(s => { const q = LIVE.th[s.ticker]; if (q) s.simPrice = q.l; });
const nf = (n, d = 2) => Number(n).toLocaleString('en-US', {minimumFractionDigits:d, maximumFractionDigits:d});
