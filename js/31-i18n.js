/* ================= TH / EN (judges' comment 4) =================
   Scope: the demo screens' UI text (home, stock card, simulated buy, tab bar, the what-if / chart / scenario cards)
   and the AI's reply language. Company facts from Thai filings and news stay in Thai.
   t(key, vars): English when chosen and present, else Thai; '' for an unknown key (never the key name). */
var I18N = {
th:{
  'sh.notes':'โน้ตสำหรับการนำเสนอ', 'sh.fab':'คุยกับน้องฮูก AI', 'sh.fabTitle':'คุยกับน้องฮูก · ลากไปวางที่ไหนก็ได้', 'sh.menu':'เมนูหลัก', 'sh.sheet':'คุยกับน้องฮูก', 'sh.back':'กลับ',
  'sh.title':'คุยกับน้องฮูก (AI)', 'sh.icPre':'อยากได้คำแนะนำเฉพาะตัว', 'sh.ic':'คุยกับผู้เชี่ยวชาญ (IC)', 'sh.input':'พิมพ์คำถามถึงน้องฮูก', 'sh.inputPh':'ถามเรื่องหุ้นหรือกองทุน', 'sh.send':'ส่งคำถาม',
  'lang.switch':'EN', 'lang.switchAria':'Switch to English',
  'nav.home':'หน้าแรก', 'nav.market':'ตลาด', 'nav.funds':'กองทุน', 'nav.port':'ทรัพย์สิน', 'nav.tx':'รายการ', 'nav.reels':'คลิปสั้น',
  'demo.bar':'ข้อมูลจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง', 'demo.price':'ราคาจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง',
  'home.profile':'เปิดโปรไฟล์ เติมเงิน และตั้งค่า เงินพร้อมลงทุน {bal} บาท',
  'home.h1':'หุ้นของแบรนด์ที่คุณใช้ทุกวัน', 'home.searchAria':'ค้นหาด้วยชื่อแบรนด์หรือชื่อหุ้น', 'home.searchPh':'ลองพิมพ์ เซเว่น, AIS, คาเฟ่อเมซอน',
  'home.brands':'หุ้นของแบรนด์ดัง', 'home.brandsSub':'{n} ตัว · งบจริงปี 2568', 'home.catAria':'กรองตามหมวด',
  'cat.all':'ทั้งหมด', 'cat.food':'กินดื่ม', 'cat.shop':'ช้อป', 'cat.tech':'มือถือ เน็ต', 'cat.life':'ไลฟ์สไตล์', 'cat.watch':'★ ที่ติดตาม',
  'sgn.ok':'ยังไม่เจอ', 'sgn.warn':'มีเรื่องควรระวัง', 'sgn.crit':'มีเรื่องรุนแรง', 'sgn.know':'ระวัง {n} เรื่อง', 'sgn.okLong':'ยังไม่เจอเรื่องต้องระวัง',
  'home.noresult':'ยังไม่มีหุ้นนี้ในเดโม ลองพิมพ์ชื่อแบรนด์อื่น', 'home.gloss':'ศัพท์หุ้นใน 10 วิ', 'home.glossSub':'แตะเพื่ออ่าน',
  'home.disclaimer':'ป้าย "ระวัง" นับจาก 6 เรื่องที่ Trinity 2.0 ตรวจจากงบและข่าวที่เผยแพร่ (ดูวงแหวนเต็มในการ์ดหุ้นแต่ละตัว) การ์ดเป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่คำแนะนำการลงทุน',
  'home.thaiData':'ข้อมูลบริษัทมาจากงบและข่าวภาษาไทย', 'home.recent':'ดูล่าสุด',
  'path.title':'เส้นทางมือใหม่', 'path.hide':'ซ่อนการ์ดเส้นทางมือใหม่', 'path.quiz':'ด่านมือใหม่', 'path.passed':'ผ่านแล้ว', 'path.quizSub':'3 ข้อ ไม่ถึง 1 นาที',
  'path.buy':'ซื้อจำลอง', 'path.buyN':'{n} / 3 ครั้ง', 'path.open':'เปิดบัญชีจริง', 'path.unlocked':'ปลดล็อกแล้ว', 'path.locked':'ปลดล็อกเมื่อครบ 2 ขั้นแรก',
  'path.ctaQuiz':'เริ่มด่านมือใหม่', 'path.ctaPick':'เลือกหุ้นที่จะลองซื้อ', 'path.ctaOpen':'ดูวิธีเปิดบัญชีจริง',
  'bn.aria':'ข่าวและแนะนำ', 'bn.slide':'{i} จาก {n}', 'bn.pick':'เลือกแผ่น', 'bn.dot':'แผ่นที่ {i}',
  'bn.k1':'คลิปสั้น · มีเสียง', 'bn.t1':'น้องฮูกสรุปบทวิเคราะห์ PTT', 'bn.d1':'ฟังจบใน 1 นาที จากบทวิเคราะห์ <span class="nw">บล.ทรีนีตี้</span>', 'bn.c1':'ดูคลิป',
  'bn.k2':'พร้อมแล้ว', 'bn.t2':'ผ่านด่านมือใหม่แล้ว ลองซื้อจำลองดู', 'bn.d2':'เริ่มจากหุ้นแบรนด์ที่ใช้ทุกวัน เงินจำลอง ไม่ใช่เงินจริง', 'bn.c2':'เลือกหุ้น',
  'bn.k3':'มือใหม่เริ่มตรงนี้', 'bn.t3':'ด่านมือใหม่ 3 ข้อ ไม่ถึง 1 นาที', 'bn.d3':'ผ่านแล้วได้ป้ายติดโปรไฟล์ และซื้อจำลองได้', 'bn.c3':'เริ่มเลย',
  'bn.k4':'ฟีเจอร์ใหม่', 'bn.t4':'เทียบหุ้น 2 ตัว ทีละข้อ', 'bn.d4':'CBG กับ OSP ใครกำไรโต ใครหนี้น้อย ดูจากงบจริง', 'bn.c4':'ลองเทียบ',
  'ipo.back':'กลับหน้าแรก', 'ipo.realFin':'งบจริงปี 2568', 'ipo.watch':'ติดตาม', 'ipo.unwatch':'เลิกติดตาม', 'ipo.sector':'หมวด',
  'ipo.baht':'บาท', 'ipo.tabsAria':'หัวข้อในการ์ด', 'tab.summary':'สรุป', 'tab.fin':'งบ', 'tab.news':'ข่าว', 'tab.ai':'ถาม AI',
  'ipo.finSrc':'ที่มาของตัวเลขงบ', 'ipo.disclaimer':'การ์ดนี้ให้ข้อมูลประกอบการตัดสินใจ ไม่ใช่คำแนะนำให้ซื้อหรือไม่ซื้อ',
  'ipo.buyLocal':'เงินจำลอง · ราคา SETSMART', 'ipo.buyMock':'เงินจำลอง ไม่ใช่เงินจริง', 'ipo.perShare':'บาท/หุ้น', 'ipo.buy':'ซื้อจำลอง',
  'chk.pass':'ผ่าน', 'chk.na':'ไม่มีข้อมูล', 'chk.naText':'ยังไม่มีข้อมูล', 'chk.crit':'รุนแรง', 'chk.warn':'ควรระวัง', 'chk.upto':'ข้อมูลถึง {d}',
  'chk.count':'เรื่องต้องระวัง', 'chk.none':'ยังไม่เจอเรื่องต้องระวัง', 'chk.of6':'จาก 6 เรื่องที่ตรวจ', 'chk.critN':'รุนแรง {n}', 'chk.naN':'ยังไม่มีข้อมูล {n}', 'chk.more':'อ่านสรุปเต็ม',
  'ok.growth':'กำไรโต', 'ok.oneoff':'ไม่มีรายการพิเศษก้อนใหญ่ในกำไร', 'ok.debt':'หนี้ไม่สูงเมื่อเทียบกับทุน', 'ok.price':'ราคาไม่แพงกว่าค่าเฉลี่ยกลุ่ม', 'ok.div':'ปันผลสม่ำเสมอ', 'ok.swing':'ราคาไม่เหวี่ยงแรง',
  'top.growth':'การเติบโตของกำไร', 'top.oneoff':'รายการพิเศษในกำไร', 'top.debt':'หนี้เทียบกับทุน', 'top.price':'ราคาเทียบกับกลุ่ม', 'top.div':'ความสม่ำเสมอของปันผล', 'top.swing':'ความเหวี่ยงของราคา',
  'fold.what':'บริษัทนี้ทำอะไร', 'fold.good':'จุดแข็ง', 'fold.warn':'เรื่องที่ต้องระวัง', 'fold.hold':'ผู้ถือหุ้นใหญ่', 'fold.fund':'กองทุนที่ถือหุ้นนี้', 'fold.ask':'คำถามที่ควรถามก่อนตัดสินใจ',
  'ipo.srcBtn':'ดูที่มาของตัวเลข', 'ipo.compare':'เทียบกับหุ้นอื่น', 'ipo.share':'แชร์การ์ด', 'ipo.reel':'ดูการ์ดนี้เป็นคลิปสั้น', 'ipo.compareS':'เทียบ', 'ipo.shareS':'แชร์', 'ipo.reelS':'คลิป',
  'buy.backReel':'กลับไปที่คลิป', 'buy.backCard':'กลับไปที่การ์ด', 'buy.simChip':'โหมดจำลอง ไม่ใช่การซื้อจริง', 'buy.title':'ซื้อหุ้น {tk}',
  'buy.unitLocal':'บาทต่อหุ้น · อ้างอิง SETSMART ใช้ภายในทีม (ซื้อจำลอง)', 'buy.unitMock':'บาทต่อหุ้น · ราคาจำลองสำหรับเดโม',
  'buy.sent':'ส่งคำสั่งซื้อจำลองแล้ว', 'buy.sentLine':'ซื้อ {tk} {q} หุ้น ที่ {p} บาท รวมประมาณ {total} บาท',
  'buy.simNote':'นี่คือการจำลอง ไม่มีเงินหรือหุ้นเปลี่ยนมือ ในเวอร์ชันจริง ปุ่มนี้จะส่งคำสั่งผ่านบัญชีหุ้นของผู้ใช้กับโบรกเกอร์',
  'buy.balLeft':'เงินพร้อมลงทุนเหลือ ฿ {bal}', 'buy.toPort':'ดูพอร์ตหุ้นของฉัน', 'buy.read6':'ก่อนซื้อ อ่าน 6 เรื่องนี้แล้วหรือยัง',
  'buy.noWarn':'ยังไม่เจอเรื่องที่ต้องระวังจากข้อมูลที่มี', 'buy.naN':'อีก {n} เรื่องยังไม่มีข้อมูล', 'buy.readCard':'อ่านการ์ดเต็ม',
  'buy.qty':'จำนวนหุ้น', 'buy.less':'ลดจำนวนหุ้น', 'buy.more':'เพิ่มจำนวนหุ้น', 'buy.nShares':'{n} หุ้น', 'buy.about1000':'ราว 1,000 บาท',
  'buy.gross':'ราคา × จำนวน', 'buy.fee':'ค่าธรรมเนียม 0.062% (จำลอง)', 'buy.total':'รวมที่ต้องจ่าย', 'buy.budget':'งบลงทุนเดือนนี้ที่ตั้งไว้ {b} บาท (จำลอง)',
  'buy.low52':'ราคาต่ำสุดรอบปีที่การ์ดอ้างอิงคือ {p} บาท',
  'buy.ack':'ฉันอ่านเรื่องที่ควรรู้ของ {tk} แล้ว และเข้าใจว่าราคาหุ้นขึ้นลงได้ อาจขาดทุนได้', 'buy.confirm':'ส่งคำสั่งซื้อจำลอง',
  'buy.disclaimer':'หน้านี้เป็นไอเดียสำหรับนำเสนอ ราคาและค่าธรรมเนียมเป็นตัวเลขจำลอง ไม่ใช่คำแนะนำการลงทุน',
  'buy.baht':'{n} บาท', 'buy.budgetAria':'ใช้งบไป {p}% ของงบเดือนนี้', 'buy.over':'เกินงบที่ตั้งไว้ {n} บาท ลองลดจำนวนหุ้นดูก่อน', 'buy.under':'ยังอยู่ในงบ เหลืออีก {n} บาท',
  'buy.odd':'ซื้อต่ำกว่า 100 หุ้นจะเป็นหุ้นเศษ (odd lot) ซึ่งซื้อขายแยกกระดาน', 'buy.board':'ครบ 100 หุ้นขึ้นไป ซื้อขายในกระดานปกติ', 'buy.topup':'เติมเงินได้ที่หน้าโปรไฟล์',
  'wi.title':'ถ้าราคาลง เงินเหลือเท่าไร', 'wi.amount':'เงินที่ลงทุน (บาท)', 'wi.fromOrder':'คิดจากราคา × จำนวนหุ้นที่เลือก', 'wi.change':'ราคาเปลี่ยน',
  'wi.slider':'เลื่อนเพื่อเลือกว่าราคาขึ้นหรือลงกี่เปอร์เซ็นต์', 'wi.baht':'บาท', 'wi.left':'เงินเหลือ', 'wi.become':'เงินเป็น', 'wi.same':'เงินเท่าเดิม',
  'wi.down':'ลด', 'wi.up':'เพิ่ม', 'wi.needNum':'กรอกจำนวนเงินเป็นตัวเลขมากกว่า 0',
  'wi.note':'ตัวอย่างคำนวณ ไม่ใช่การทำนาย ราคาจริงอาจลงมากกว่านี้ และไม่รวมค่าธรรมเนียม',
  'pc.title':'กราฟราคาย้อนหลัง', 'pc.titleFund':'กราฟ NAV ย้อนหลัง', 'pc.range':'ช่วงเวลา', 'pc.1M':'1 เดือน', 'pc.6M':'6 เดือน', 'pc.1Y':'1 ปี',
  'pc.loading':'กำลังโหลด NAV จาก ก.ล.ต.…', 'pc.error':'ตอนนี้โหลดข้อมูลไม่ได้', 'pc.retry':'ลองใหม่', 'pc.pending':'ยังอ่านประวัติ NAV ไม่ครบ เปิดหน้านี้อีกครั้งภายหลัง', 'pc.mock':'ข้อมูลจำลอง',
  'pc.notEnough':'ข้อมูลยังไม่พอสำหรับวาดกราฟช่วงนี้ (เช่น กองเพิ่งเปิด)', 'pc.aria':'กราฟช่วง', 'pc.lohi':'ต่ำสุด', 'pc.hi':'สูงสุด',
  'pc.past':'ราคาในอดีตไม่ได้บอกราคาในอนาคต', 'pc.src':'ที่มา', 'pc.srcMock':'ข้อมูลจำลองสำหรับเดโม ไม่ใช่ราคาตลาดจริง',
  'pc.srcSet':'ราคาปิดรายวัน SETSMART ในเครื่อง · ใช้ภายในทีม', 'pc.srcSec':'NAV ต่อหน่วยจาก SEC Open Data (ก.ล.ต.)',
  'sc.title':'สถานการณ์จำลอง: เงิน 10,000 บาท ใน 5 ปี', 'sc.chip':'สมมติ', 'sc.how':'เทียบดูว่าเงินจะเป็นเท่าไรในแต่ละสมมติฐาน คิดแบบทบต้นปีละครั้ง ไม่หักค่าธรรมเนียมและภาษี',
  'sc.histT':'ของจริงในอดีต: ถือ 5 ปีได้ปีละเท่าไร (เริ่มปี {from} ขึ้นไป)', 'sc.histDiv':'รวมปันผล ได้เฉลี่ย {avg}% ต่อปี', 'sc.histPrice':'ราคาอย่างเดียว ไม่รวมปันผล เฉลี่ยแค่ {avg}% ต่อปี และขาดทุน {neg}% ของช่วงเวลา ตลาดไทยช่วงหลังเป็น sideway ปันผลจึงสำคัญมาก', 'sc.histSrc':'ที่มา: ราคารายเดือนของกองทุน ETF ดัชนี SET50 (TDEX) จาก Yahoo Finance ทุกช่วง 5 ปีที่เริ่มตั้งแต่ปี 2553 รวม {n} ช่วง ผลในอดีตไม่ได้บอกอนาคต', 'sc.bNeg':'ขาดทุน', 'sc.b05':'0–5%', 'sc.b510':'5–10%', 'sc.b10':'เกิน 10%',
  'sc.ifRate':'ถ้าได้', 'sc.perYear':'ต่อปี', 'sc.baht':'บาท', 'sc.warn':'สถานการณ์จำลอง ไม่ใช่การทำนาย ผลตอบแทนจริงอาจต่างหรือขาดทุนได้',
  'ai.forecast':'ไม่มีใครรู้ราคาหรือผลตอบแทนในอนาคต น้องฮูกจึงไม่ทำนาย ลองดูการ์ด "สถานการณ์จำลอง" ว่าเงินจะเป็นเท่าไรถ้าได้ 0% 5% หรือ 10% ต่อปี และดูกราฟราคาย้อนหลังในการ์ดหุ้นหรือกองทุน',
  'ai.noAdvice':'น้องฮูกบอกไม่ได้ว่าควรซื้อหรือขาย เพราะเป็นการตัดสินใจของคุณ และแอปนี้ไม่ใช่ผู้แนะนำการลงทุน',
  'ai.replyLang':'ตอบเป็นภาษาไทย'
},
en:{
  'sh.notes':'Presentation notes', 'sh.fab':'Chat with Nong Hook AI', 'sh.fabTitle':'Chat with Nong Hook · drag it anywhere', 'sh.menu':'Main menu', 'sh.sheet':'Chat with Nong Hook', 'sh.back':'Back',
  'sh.title':'Chat with Nong Hook (AI)', 'sh.icPre':'Want advice for you personally?', 'sh.ic':'Talk to an expert (IC)', 'sh.input':'Type a question for Nong Hook', 'sh.inputPh':'Ask about stocks or funds', 'sh.send':'Send question',
  'lang.switch':'ไทย', 'lang.switchAria':'เปลี่ยนเป็นภาษาไทย',
  'nav.home':'Home', 'nav.market':'Market', 'nav.funds':'Funds', 'nav.port':'Assets', 'nav.tx':'Activity', 'nav.reels':'Clips',
  'demo.bar':'Demo data · not real market prices', 'demo.price':'Demo price · not a real market price',
  'home.profile':'Open profile, top up and settings. Cash ready to invest {bal} baht',
  'home.h1':'Stocks of the brands you use every day', 'home.searchAria':'Search by brand or stock name', 'home.searchPh':'Try 7-Eleven, AIS, Cafe Amazon',
  'home.brands':'Popular brands', 'home.brandsSub':'{n} stocks · real 2025 financials', 'home.catAria':'Filter by category',
  'cat.all':'All', 'cat.food':'Food & drink', 'cat.shop':'Shopping', 'cat.tech':'Mobile & net', 'cat.life':'Lifestyle', 'cat.watch':'★ Watching',
  'sgn.ok':'Nothing found', 'sgn.warn':'Worth a look', 'sgn.crit':'Serious', 'sgn.know':'Watch {n}', 'sgn.okLong':'Nothing to watch out for yet',
  'home.noresult':'This stock is not in the demo yet. Try another brand.', 'home.gloss':'Stock words in 10 seconds', 'home.glossSub':'Tap to read',
  'home.disclaimer':'"Watch" counts the 6 checks Trinity 2.0 runs on published financials and news (see the full ring on each stock card). Cards are information to help you decide, not investment advice.',
  'home.thaiData':'Company facts come from Thai filings and news, so they are shown in Thai.', 'home.recent':'Recently viewed',
  'path.title':'Beginner path', 'path.hide':'Hide the beginner path card', 'path.quiz':'Beginner quiz', 'path.passed':'Passed', 'path.quizSub':'3 questions, under 1 minute',
  'path.buy':'Simulated buy', 'path.buyN':'{n} / 3 times', 'path.open':'Open a real account', 'path.unlocked':'Unlocked', 'path.locked':'Unlocks after the first 2 steps',
  'path.ctaQuiz':'Start the beginner quiz', 'path.ctaPick':'Pick a stock to try', 'path.ctaOpen':'How to open a real account',
  'bn.aria':'News and tips', 'bn.slide':'{i} of {n}', 'bn.pick':'Choose a slide', 'bn.dot':'Slide {i}',
  'bn.k1':'Short clip · with audio', 'bn.t1':'Nong Hook sums up a PTT research note', 'bn.d1':'1 minute to listen, from a <span class="nw">Trinity Securities</span> report (clip in Thai)', 'bn.c1':'Watch',
  'bn.k2':'Ready', 'bn.t2':'Quiz passed. Try a simulated buy', 'bn.d2':'Start with a brand you use every day. Demo money, not real money', 'bn.c2':'Pick a stock',
  'bn.k3':'New? Start here', 'bn.t3':'Beginner quiz: 3 questions, under 1 minute', 'bn.d3':'Pass to get a profile badge and unlock simulated buying', 'bn.c3':'Start',
  'bn.k4':'New feature', 'bn.t4':'Compare 2 stocks, point by point', 'bn.d4':'CBG vs OSP: whose profit grows, whose debt is lower, from real financials', 'bn.c4':'Compare',
  'ipo.back':'Back to home', 'ipo.realFin':'Real 2025 financials', 'ipo.watch':'Watch', 'ipo.unwatch':'Stop watching', 'ipo.sector':'Sector: ',
  'ipo.baht':'baht', 'ipo.tabsAria':'Card sections', 'tab.summary':'Summary', 'tab.fin':'Financials', 'tab.news':'News', 'tab.ai':'Ask AI',
  'ipo.finSrc':'Source of financial figures', 'ipo.disclaimer':'This card is information to help you decide. It is not advice to buy or not to buy.',
  'ipo.buyLocal':'Demo money · SETSMART price', 'ipo.buyMock':'Demo money', 'ipo.perShare':'baht/share', 'ipo.buy':'Simulated buy',
  'chk.pass':'Passed', 'chk.na':'No data', 'chk.naText':'no data yet', 'chk.crit':'Serious', 'chk.warn':'Worth a look', 'chk.upto':'data up to {d}',
  'chk.count':'things to watch', 'chk.none':'Nothing to watch out for yet', 'chk.of6':'of 6 checks', 'chk.critN':'{n} serious', 'chk.naN':'{n} without data', 'chk.more':'Read full summary',
  'ok.growth':'Profit is growing', 'ok.oneoff':'No big one-off items in profit', 'ok.debt':'Debt is not high next to equity', 'ok.price':'Price not above the sector average', 'ok.div':'Steady dividends', 'ok.swing':'Price does not swing hard',
  'top.growth':'Profit growth', 'top.oneoff':'One-off items in profit', 'top.debt':'Debt vs equity', 'top.price':'Price vs sector', 'top.div':'Dividend consistency', 'top.swing':'Price swings',
  'fold.what':'What this company does', 'fold.good':'Strengths', 'fold.warn':'Things to watch', 'fold.hold':'Major shareholders', 'fold.fund':'Funds holding this stock', 'fold.ask':'Questions to ask before deciding',
  'ipo.srcBtn':'See where this number comes from', 'ipo.compare':'Compare with another stock', 'ipo.share':'Share card', 'ipo.reel':'Watch this card as a short clip', 'ipo.compareS':'Compare', 'ipo.shareS':'Share', 'ipo.reelS':'Clip',
  'buy.backReel':'Back to the clip', 'buy.backCard':'Back to the card', 'buy.simChip':'Simulation, not a real purchase', 'buy.title':'Buy {tk}',
  'buy.unitLocal':'baht/share · SETSMART price, team use only (simulated)', 'buy.unitMock':'baht/share · demo price',
  'buy.sent':'Simulated order sent', 'buy.sentLine':'Bought {q} shares of {tk} at {p} baht, about {total} baht in total',
  'buy.simNote':'This is a simulation. No money or shares change hands. In a real version this button would send the order through your broker account.',
  'buy.balLeft':'Cash ready to invest: ฿ {bal}', 'buy.toPort':'See my stock portfolio', 'buy.read6':'Before buying, have you read these 6 checks?',
  'buy.noWarn':'Nothing to watch out for in the data we have', 'buy.naN':'{n} more checks have no data yet', 'buy.readCard':'Read the full card',
  'buy.qty':'Number of shares', 'buy.less':'Fewer shares', 'buy.more':'More shares', 'buy.nShares':'{n} shares', 'buy.about1000':'About 1,000 baht',
  'buy.gross':'Price × shares', 'buy.fee':'Fee 0.062% (simulated)', 'buy.total':'Total to pay', 'buy.budget':'Your investing budget this month: {b} baht (simulated)',
  'buy.low52':'The lowest price in the past year on this card is {p} baht',
  'buy.ack':'I have read what to know about {tk} and understand the price can go up or down, and I can lose money.', 'buy.confirm':'Send simulated order',
  'buy.disclaimer':'This page is an idea for the pitch. Prices and fees are simulated. Not investment advice.',
  'buy.baht':'{n} baht', 'buy.budgetAria':'{p}% of this month\'s budget used', 'buy.over':'{n} baht over your budget. Try fewer shares first.', 'buy.under':'Within budget, {n} baht left',
  'buy.odd':'Under 100 shares is an odd lot, traded on a separate board', 'buy.board':'100 shares or more trade on the main board', 'buy.topup':'Top up on the profile page.',
  'wi.title':'If the price drops, how much is left?', 'wi.amount':'Amount invested (baht)', 'wi.fromOrder':'Based on price × shares chosen', 'wi.change':'Price change',
  'wi.slider':'Slide to choose how many percent the price goes up or down', 'wi.baht':'baht', 'wi.left':'You would have', 'wi.become':'It would become', 'wi.same':'Unchanged at',
  'wi.down':'down', 'wi.up':'up', 'wi.needNum':'Enter an amount, a number above 0',
  'wi.note':'A worked example, not a prediction. Real prices can fall further than this. Fees not included.',
  'pc.title':'Past price chart', 'pc.titleFund':'Past NAV chart', 'pc.range':'Time range', 'pc.1M':'1 month', 'pc.6M':'6 months', 'pc.1Y':'1 year',
  'pc.loading':'Loading NAV from the SEC…', 'pc.error':'Could not load the data right now', 'pc.retry':'Try again', 'pc.pending':'Still reading the NAV history. Open this page again later.', 'pc.mock':'Demo data',
  'pc.notEnough':'Not enough data to draw this range yet (for example, a new fund)', 'pc.aria':'Chart for', 'pc.lohi':'Low', 'pc.hi':'High',
  'pc.past':'Past prices do not tell future prices', 'pc.src':'Source', 'pc.srcMock':'Demo data, not real market prices',
  'pc.srcSet':'Daily SETSMART closes on this computer · team use only', 'pc.srcSec':'NAV per unit from SEC Open Data (Thailand SEC)',
  'sc.title':'Scenario: 10,000 baht over 5 years', 'sc.chip':'What if', 'sc.how':'Compare what the money becomes under each assumption. Compounded once a year, before fees and tax.',
  'sc.histT':'What really happened: yearly return over 5 years (starting {from} or later)', 'sc.histDiv':'With dividends: {avg}% a year on average', 'sc.histPrice':'Price only, no dividends: just {avg}% a year on average, and a loss in {neg}% of the stretches. Thai stocks moved sideways lately, so dividends matter a lot', 'sc.histSrc':'Source: monthly prices of TDEX, an ETF that tracks the SET50 index (Yahoo Finance), every 5-year stretch starting from 2010, {n} stretches. The past does not tell the future.', 'sc.bNeg':'Loss', 'sc.b05':'0–5%', 'sc.b510':'5–10%', 'sc.b10':'Over 10%',
  'sc.ifRate':'If it earns', 'sc.perYear':'a year', 'sc.baht':'baht', 'sc.warn':'A scenario, not a prediction. Real returns can differ, or be a loss.',
  'ai.forecast':'Nobody knows future prices or returns, so Nong Hook does not predict them. See the "Scenario" card for what money becomes at 0%, 5% or 10% a year, and the past price chart on the stock or fund card.',
  'ai.noAdvice':'Nong Hook cannot tell you whether to buy or sell. That is your decision, and this app is not an investment adviser.',
  'ai.replyLang':'Reply in English. Keep Thai company names and numbers as they are in the facts.'
}};
/* English glossary, same order and examples as GLOSS in 02-data-stocks.js */
var GLOSS_EN = [
  ['Share', 'A small piece of a company', 'What: buying a share makes you a tiny owner of the company.\nExample: a coffee shop is split into 100 parts. You buy 1 = you own 1%. If the shop makes 10,000 baht profit, your part is 100 baht.\nHow to use: when the shop sells well, more people want its shares and the price goes up. When it sells badly, the price can fall and you can lose money.'],
  ['P/E', 'Expensive or cheap, compared with profit', 'What: how many times the yearly profit you pay for a share.\nExample: price 64 baht, profit 4 baht per share a year → P/E = 64 ÷ 4 = 16, like waiting 16 years of profit to get back what you paid.\nHow to use: compare with similar companies. Lower looks cheaper, but a one-off high profit year can make it look cheaper than it is.'],
  ['Dividend', 'Money the company shares out', 'What: the company makes a profit and pays part of it to shareholders.\nExample: you hold 100 shares and get 1.65 baht each → 165 baht, or 148.50 baht after the 10% tax, paid into your account.\nHow to use: some companies pay every year, some skip a year. Nobody guarantees it.'],
  ['XD', 'Buy from today, no dividend this time', 'What: the cut-off day. Buy on or after it and you miss this dividend.\nExample: XD is 30 April. Buy on the 29th → you get it. Buy on the 30th → you do not.\nHow to use: on the XD day the price usually drops by about the dividend, so buying just before XD is not free money.'],
  ['D/E', 'How much debt', 'What: how many baht the company borrowed for every 1 baht of the owners\' money.\nExample: the coffee shop has 100 baht from its owners and borrows 35 baht from a bank → D/E = 35 ÷ 100 = 0.35.\nHow to use: more debt means more interest, which hurts when sales are bad. Banks normally have a high D/E, so compare with the same kind of business.'],
  ['Gross profit', 'Sales minus what the goods cost', 'What: money from sales minus the cost of what was sold, before other costs.\nExample: a coffee sells for 100 baht, beans, milk and cup cost 60 baht → gross profit 40 baht.\nHow to use: a big number means it sells well above its cost.'],
  ['Net profit', 'What is really left after everything', 'What: gross profit after rent, salaries, interest and tax.\nExample: gross profit 40 baht, minus rent and staff 20, interest 5, tax 3 → 12 baht left.\nHow to use: this is the "profit" number news headlines usually use.'],
  ['Core profit', 'Profit from the main business', 'What: net profit without one-off money.\nExample: net profit 12 baht, but 4 baht came from selling old tables once → core profit 8 baht.\nHow to use: one-off money may not come back next year. Core profit shows what the main business really earns.'],
  ['SET / mai', 'Where shares are traded', 'What: the markets where people buy and sell shares. SET has large companies, mai has medium and small ones.\nExample: CPALL is on the SET, traded Monday to Friday 10:00–12:30 and 14:30–16:30.\nHow to use: one stock account buys on both. Every company in this demo is on the SET.'],
  ['DCA', 'Buy the same amount every month', 'What: put in the same money every month without guessing when it is cheap.\nExample: 1,000 baht a month. Price 50 → 20 shares. Next month price 40 → 25 shares.\nHow to use: you get more shares when cheap and fewer when expensive, but it does not stop losses. Try it in Assets > Time machine.'],
];
var LANG = (() => { try { const l = localStorage.getItem('trinity.lang'); return l === 'en' ? 'en' : 'th'; } catch(e){ return 'th'; } })();
function t(key, vars){
  const s = (LANG === 'en' && I18N.en[key]) || I18N.th[key] || '';
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] !== undefined ? String(vars[k]) : m) : s;
}
function setLang(lang){
  if (lang !== 'th' && lang !== 'en') return;
  LANG = lang;
  try { localStorage.setItem('trinity.lang', lang); } catch(e){}
  /* keep what the user typed on home (search + category) across the rebuild */
  if (typeof document !== 'undefined' && document.getElementById && typeof state === 'object'){
    const f = document.getElementById('find'), c = document.querySelector && document.querySelector('[data-cat-btn][aria-pressed="true"]');
    if (f) state.langKeep = {find:f.value, cat:c ? c.dataset.catBtn : 'all'};
  }
  i18nStatic();
  if (typeof rerender === 'function') rerender(true);
}
/* text that lives in index.html, outside the screens that rerender */
function i18nStatic(){
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  if (document.documentElement) document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { const s = t(el.dataset.i18n); if (s) el.textContent = s; });
  [['i18nAria', 'aria-label'], ['i18nTitle', 'title'], ['i18nPh', 'placeholder'], ['i18nAlt', 'alt']].forEach(([k, attr]) => {
    document.querySelectorAll('[data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ']').forEach(el => { const s = t(el.dataset[k]); if (s) el.setAttribute(attr, s); });
  });
}
const langBtn = () => `<button type="button" class="langbtn" data-lang="${LANG === 'en' ? 'th' : 'en'}" aria-label="${t('lang.switchAria')}">${t('lang.switch')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
i18nStatic();
