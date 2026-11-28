/* ================= major shareholders =================
   Top 5 holders per company, copied from the sources named in `src` on 28 Nov 2569 (CE 2026).
   Each list carries its own "as of" date because companies close their books on different days.
   kind: co = company / holding company · person · fund = Thai fund (Social Security, Vayupak, cooperatives)
         nvdr = Thai NVDR (SET's subsidiary; investors, mostly foreign, hold without voting rights)
         custody = foreign bank or nominee holding for its clients · self = shares the company bought back */
const HOLDER_KIND = {
  co:['บริษัท', 'บริษัทแม่หรือบริษัทที่ลงทุน'],
  person:['บุคคล', 'ผู้ก่อตั้ง ผู้บริหาร หรือครอบครัว'],
  fund:['กองทุน', 'กองทุนของรัฐหรือสหกรณ์ที่เอาเงินสมาชิกมาลงทุน'],
  nvdr:['NVDR', 'ช่องทางที่นักลงทุน ส่วนมากเป็นต่างชาติ ถือหุ้นโดยไม่มีสิทธิ์โหวต'],
  custody:['ต่างชาติ', 'ธนาคารหรือบัญชีต่างประเทศที่ถือแทนลูกค้า'],
  self:['หุ้นซื้อคืน', 'หุ้นที่บริษัทซื้อคืนจากตลาด']
};
const PANPHOL = id => ['https://aio.panphol.com/stock/' + id + '/sholder', 'Panphol AiO: ผู้ถือหุ้นใหญ่ ' + id];
const SNAP = (y, p, t) => ['https://lssmedia.setlink.set.or.th/' + y + '/' + p + '/' + t, 'SET Listed Company Snapshot'];
const HOLDERS = {
  cpall:{asof:'7 พ.ค. 2568', src:SNAP('2025', 'YE', 'CPALL-YE68-ListedCompanySnapshot-EN.html'), list:[
    ['บริษัท ซี.พี.เมอร์แชนไดซิ่ง จำกัด', 30.78, 'co'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 12.95, 'nvdr'], ['สำนักงานประกันสังคม', 3.15, 'fund'],
    ['SOUTH EAST ASIA UK (TYPE C) NOMINEES', 3.00, 'custody'], ['STATE STREET EUROPE LIMITED', 2.38, 'custody']]},
  advanc:{asof:'20 ส.ค. 2568', src:SNAP('2025', 'YE', 'ADVANC-YE68-ListedCompanySnapshot-EN.html'), list:[
    ['บมจ. กัลฟ์ ดีเวลลอปเมนท์ (GULF)', 40.44, 'co'], ['SINGTEL STRATEGIC INVESTMENTS', 19.10, 'co'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 8.36, 'nvdr'],
    ['RAFFLES NOMINEES (ถือแทน Singtel)', 4.22, 'co'], ['กองทุนรวม วายุภักษ์หนึ่ง', 2.31, 'fund']]},
  cbg:{asof:'28 ส.ค. 2569', src:PANPHOL('CBG'), list:[
    ['บริษัท เสถียรธรรมโฮลดิ้ง จำกัด', 25.01, 'co'], ['น.ส. ณัฐชไม ถนอมบูรณ์เจริญ', 21.00, 'person'], ['นาย ยืนยง โอภากุล', 7.05, 'person'],
    ['UBS AG SINGAPORE BRANCH', 4.56, 'custody'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 3.32, 'nvdr']]},
  or:{asof:'8 ก.ย. 2569', src:['https://investor.pttor.com/en/shareholder-info/major-shareholders', 'OR นักลงทุนสัมพันธ์: ผู้ถือหุ้นรายใหญ่'], list:[
    ['บมจ. ปตท. (PTT)', 75.00, 'co'], ['กองทุนรวม วายุภักษ์หนึ่ง', 1.57, 'fund'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 0.84, 'nvdr'],
    ['สหกรณ์ออมทรัพย์ กฟผ.', 0.78, 'fund'], ['SOUTH EAST ASIA UK (TYPE C) NOMINEES', 0.72, 'custody']]},
  kbank:{asof:'11 ก.ย. 2568', src:SNAP('2025', 'YE', 'KBANK-YE68-ListedCompanySnapshot-EN.html'), list:[
    ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 13.70, 'nvdr'], ['STATE STREET EUROPE LIMITED', 8.17, 'custody'], ['SOUTH EAST ASIA UK (TYPE C) NOMINEES', 5.06, 'custody'],
    ['STATE STREET BANK AND TRUST', 4.84, 'custody'], ['บมจ. กัลฟ์ ดีเวลลอปเมนท์ (GULF)', 4.53, 'co']]},
  true:{asof:'31 มี.ค. 2569', src:['https://investor.true.th/storage/content/about-true/corporate-governance/20260421-true-shareholders-en.pdf', 'TRUE นักลงทุนสัมพันธ์: Major Shareholders'], list:[
    ['กลุ่มเจริญโภคภัณฑ์ (CP)', 25.01, 'co'], ['Arise Digital Technology Co., Ltd.', 24.95, 'co'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 11.03, 'nvdr'],
    ['China Mobile International Holdings', 7.81, 'co'], ['Telenor Thailand Investments', 5.35, 'co']]},
  crc:{asof:'22 เม.ย. 2569', src:SNAP('2026', '6M', 'CRC-6M69-ListedCompanySnapshot-EN.html'), list:[
    ['บริษัท ห้างเซ็นทรัล ดีพาทเมนท์สโตร์ จำกัด', 35.06, 'co'], ['Deutsche Bank AG Singapore PWM', 4.61, 'custody'], ['สำนักงานประกันสังคม', 3.28, 'fund'],
    ['กองทุนรวม วายุภักษ์หนึ่ง', 2.77, 'fund'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 1.74, 'nvdr']]},
  mint:{asof:'28 ส.ค. 2569', src:PANPHOL('MINT'), list:[
    ['บริษัท ไมเนอร์ โฮลดิ้ง (ไทย) จำกัด', 16.17, 'co'], ['UBS AG SINGAPORE BRANCH', 11.55, 'custody'], ['นาย นิติ โอสถานุเคราะห์', 9.84, 'person'],
    ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 6.72, 'nvdr'], ['สำนักงานประกันสังคม', 3.62, 'fund']]},
  m:{asof:'27 ส.ค. 2569', src:PANPHOL('M'), list:[
    ['นาง ยุพิน ธีระโกเมน', 19.81, 'person'], ['นาย สมชาย หาญจิตต์เกษม', 16.02, 'person'], ['นาย ฤทธิ์ ธีระโกเมน', 13.36, 'person'],
    ['นาง อัมพร หาญจิตต์เกษม', 8.95, 'person'], ['น.ส. วราพร หาญจิตต์เกษม', 4.46, 'person']]},
  osp:{asof:'16 มี.ค. 2569', src:['https://www.osotspa.com/en/investor-relations/shareholder-information/major-shareholders', 'Osotspa นักลงทุนสัมพันธ์: Major Shareholders'], list:[
    ['นาย นิติ โอสถานุเคราะห์', 24.07, 'person'], ['Bank Julius Baer & Co. (Singapore)', 8.69, 'custody'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 4.26, 'nvdr'],
    ['นาย ภาสุรี โอสถานุเคราะห์', 3.35, 'person'], ['Ms. Quesara Osathanugrah', 3.14, 'person']]},
  com7:{asof:'14 ต.ค. 2569', src:PANPHOL('COM7'), list:[
    ['นาย สุระ คณิตทวีกุล', 23.93, 'person'], ['นาย พงศ์ศักดิ์ ธรรมธัชอารี', 16.43, 'person'], ['บมจ. แพลน บี มีเดีย (PLANB)', 11.01, 'co'],
    ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 5.97, 'nvdr'], ['น.ส. อารี ปรีชานุกูล', 2.98, 'person']]},
  major:{asof:'20 เม.ย. 2569', src:PANPHOL('MAJOR'), list:[
    ['นาย วิชา พูลวรลักษณ์', 37.02, 'person'], ['MAJOR ซื้อหุ้นตัวเองคืน', 7.57, 'self'], ['บริษัท ไทยเอ็นวีดีอาร์ จำกัด', 7.20, 'nvdr'],
    ['MORGAN STANLEY & CO. INTERNATIONAL', 4.69, 'custody'], ['นาย วิศรุต พูลวรลักษณ์', 4.14, 'person']]}
};
function holdersHTML(ipo){
  const h = HOLDERS[ipo.id];
  if (!h) return `<div class="card"><p class="small" style="margin:0">ยังไม่มีข้อมูลผู้ถือหุ้นใหญ่จากแหล่งที่ตรวจแล้ว</p></div>`;
  const max = h.list[0][1], top5 = h.list.reduce((s, x) => s + x[1], 0);
  const kinds = [...new Set(h.list.map(x => x[2]))];
  return `<div class="card holders">
    <p class="small muted" style="margin:0 0 10px">5 อันดับแรก ถือรวมกัน <b class="num" style="color:var(--ink)">${nf(top5)}%</b> ของหุ้นทั้งหมด</p>
    <ol class="hlist">${h.list.map(([n, p, k], i) => `<li><span class="hn"><b>${esc(n)}</b><span class="hk k-${k}">${HOLDER_KIND[k][0]}</span></span><span class="hp num">${nf(p)}%</span><i class="hb" style="--w:${Math.max(4, p / max * 100)}%" aria-hidden="true"></i></li>`).join('')}</ol>
    <ul class="hkey">${kinds.map(k => `<li><span class="hk k-${k}">${HOLDER_KIND[k][0]}</span>${HOLDER_KIND[k][1]}</li>`).join('')}</ul>
    <p class="small muted" style="margin:10px 0 0">ข้อมูล ณ ${h.asof} · ที่มา <a href="${h.src[0]}" target="_blank" rel="noopener">${esc(h.src[1])}</a> · ผู้ถือหุ้นใหญ่เปลี่ยนได้ทุกครั้งที่บริษัทปิดสมุดทะเบียน</p>
  </div>`;
}
