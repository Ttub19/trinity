/* ================= real fund figures (SEC Open Data, ก.ล.ต.) =================
   Public open data, so it is shown on the public site with its source.
   The page asks the team Worker (/fund), which holds the SEC key and walks SEC's pages for the newest NAV.
   Kept in memory for this visit; nothing about the user is sent. */
const SECF = {};
const secfNum = (v, d = 2) => (v === null || v === undefined || isNaN(v)) ? null : Number(v).toLocaleString('en-US', {minimumFractionDigits:d, maximumFractionDigits:d});
const secfDate = s => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); if (!y) return ''; const th = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']; return `${d} ${th[m - 1]} ${y + 543}`; };

function secFundCard(f){
  const map = (typeof SEC_PROJ !== 'undefined') && SEC_PROJ[f.id];
  if (!map) return '';
  return `<div class="card secfund" id="secfund" data-secfund="${f.id}" aria-live="polite">${secFundBody(f.id)}</div>`;
}
function secFundBody(id){
  const d = SECF[id];
  const head = `<div class="sfh"><b>ตัวเลขจริงจาก ก.ล.ต.</b><span class="chip c-info">ข้อมูลจริง</span></div>`;
  if (!d || d.loading) return head + '<p class="sfnote">กำลังโหลดข้อมูลจาก SEC Open Data…</p>';
  if (d.error) return head + '<p class="sfnote sfwarn">ตอนนี้โหลดข้อมูลจาก ก.ล.ต. ไม่ได้ ดูตัวเลขล่าสุดได้ในหนังสือชี้ชวนของกอง</p>';
  const cells = [];
  if (d.nav) cells.push(['NAV ล่าสุด', `${secfNum(d.nav, 4)} <small>บาท/หน่วย</small>`, d.navDate ? 'ณ ' + secfDate(d.navDate) : '']);
  else if (d.navPending) cells.push(['NAV ล่าสุด', '<small>ยังอ่านประวัติไม่ครบ</small>', 'เปิดหน้านี้อีกครั้งภายหลัง']);
  if (d.risk) cells.push(['ระดับความเสี่ยง', `${d.risk} <small>จาก 8</small>`, d.riskCode || '']);
  if (d.ret1y !== undefined && d.ret1y !== null && !isNaN(d.ret1y)) cells.push(['ผลตอบแทนย้อนหลัง 1 ปี', `${d.ret1y > 0 ? '+' : ''}${secfNum(d.ret1y)}%`, '']);
  else if (d.ret1yNav !== undefined && d.ret1yNav !== null && !isNaN(d.ret1yNav)) cells.push(['NAV เปลี่ยนไปใน 1 ปี', `${d.ret1yNav > 0 ? '+' : ''}${secfNum(d.ret1yNav)}%`, 'คำนวณจาก NAV ไม่รวมปันผลที่จ่ายออก']);
  if (d.vol1y !== undefined && d.vol1y !== null && !isNaN(d.vol1y)) cells.push(['ความผันผวน 1 ปี', `${secfNum(d.vol1y)}%`, 'ยิ่งสูง ราคายิ่งขึ้นลงแรง']);
  if (!cells.length) return head + '<p class="sfnote">กองนี้ยังไม่มี NAV หรือผลตอบแทนใน ก.ล.ต. (กองเพิ่งเปิดหรืออยู่ช่วงเสนอขาย)</p>' + secfSrc(d);
  const f = FUNDS[id];
  const mismatch = d.risk && f && f.risk && d.risk !== f.risk ? `<p class="sfnote sfwarn">ระดับความเสี่ยงล่าสุดใน ก.ล.ต. คือ ${d.risk} ต่างจากที่แอปบันทึกไว้ (${f.risk}) ให้ยึดตาม ก.ล.ต.</p>` : '';
  return head + `<div class="sfgrid">${cells.map(([l, v, s]) => `<div><span>${l}</span><b class="num">${v}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('')}</div>` + mismatch +
    `<p class="sfnote">ผลตอบแทนในอดีตไม่ได้บอกผลตอบแทนในอนาคต${d.perfDate ? ' · ความผันผวนจาก Factsheet รอบ ' + secfDate(d.perfDate) : ''}${d.ret1yFrom ? ' · NAV 1 ปีเทียบกับวันที่ ' + secfDate(d.ret1yFrom) : ''}</p>` + secfSrc(d);
}
const secfSrc = d => `<p class="sfnote">ที่มา: <a href="https://secopendata.sec.or.th/">SEC Open Data (ก.ล.ต.)</a> · ${esc(d.proj || '')}</p>`;

async function secFundLoad(id){
  if (SECF[id] && !SECF[id].error) return;
  const [proj, cls] = SEC_PROJ[id];
  SECF[id] = {loading:true};
  try {
    if (typeof AI_ENDPOINT === 'undefined' || !AI_ENDPOINT) throw new Error('no endpoint');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
    const r = await fetch(AI_ENDPOINT.replace(/\/+$/, '') + '/fund', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({proj, cls}), signal:ctl.signal});
    clearTimeout(t);
    if (!r.ok) throw new Error('http ' + r.status);
    SECF[id] = await r.json();
    /* a fund with a long NAV history is read over a few calls; the Worker remembers where it stopped */
    for (let i = 0; i < 4 && SECF[id].navPending; i++){
      try {
        const ctl2 = new AbortController(), t2 = setTimeout(() => ctl2.abort(), 25000);
        const r2 = await fetch(AI_ENDPOINT.replace(/\/+$/, '') + '/fund', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({proj, cls}), signal:ctl2.signal}).finally(() => clearTimeout(t2));
        if (!r2.ok) break;
        SECF[id] = await r2.json();
      } catch(e2){ break; } /* keep the last good reply; the card says the history is still being read */
    }
  } catch(e){ SECF[id] = {error:String(e && e.message || e)}; }
  const box = document.getElementById('secfund');
  if (box && box.dataset.secfund === id) box.innerHTML = secFundBody(id);
}
function secFundCheck(){
  if (state.screen !== 'fund' || !state.fund || typeof SEC_PROJ === 'undefined' || !SEC_PROJ[state.fund]) return;
  if (!SECF[state.fund] || SECF[state.fund].error) secFundLoad(state.fund);
}
if (typeof rerender === 'function'){ const _rr2 = rerender; rerender = function(){ const r = _rr2.apply(this, arguments); secFundCheck(); return r; }; }
