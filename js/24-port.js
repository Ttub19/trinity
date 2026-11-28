/* ================= portfolio, transactions, follow, compare, share, quiz, journal, open account =================
   Everything here is a simulation kept in this browser (localStorage). No money or order leaves the device. */
const LS = {
  get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const PORT_KEYS = ['trinity.port.v1', 'trinity.watchs.v1', 'trinity.quiz.v1', 'trinity.journal.v1'];
const BACK_SVG = '<svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GOLD_G = 15.244;          // grams in 1 baht-weight of 96.5% gold bar
const DEMO_MIN = 100;           // demo minimum for funds and gold when the source gives none
/* 1-year lows quoted in the cards' own "price swing" signals (CBG to Aug 2568, OSP to Jul 2568) */
IPOS.cbg.low52 = 46.50; IPOS.osp.low52 = 12.90;

/* ---------- state ---------- */
function port(){
  if (!state.port){
    const p = LS.get('trinity.port.v1', null);
    state.port = p && p.stocks ? p : {stocks:{}, funds:{}, gold:{w:0, cost:0}};
  }
  return state.port;
}
const savePort = () => LS.set('trinity.port.v1', state.port);
state.watchS = LS.get('trinity.watchs.v1', []).filter(id => IPOS[id]);
function toggleWatchS(id){
  const i = state.watchS.indexOf(id);
  if (i < 0) state.watchS.push(id); else state.watchS.splice(i, 1);
  LS.set('trinity.watchs.v1', state.watchS);
  toast(i < 0 ? `ติดตาม ${IPOS[id].ticker} แล้ว ดูได้ที่ชิป "ที่ติดตาม" หน้าแรก` : `เลิกติดตาม ${IPOS[id].ticker} แล้ว`);
}
const quizPassed = () => LS.get('trinity.quiz.v1', false) === true;
function journal(){ if (!state.journal) state.journal = LS.get('trinity.journal.v1', []); return state.journal; }
const saveJournal = () => LS.set('trinity.journal.v1', state.journal);
const buyCount = () => walletState().tx.filter(t => t.k === 'out').length;
const openUnlocked = () => buyCount() >= 3 && quizPassed();
const pxOf = id => (LIVE.th[IPOS[id].ticker] || {}).l || IPOS[id].simPrice;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

/* one place that moves money and units: wallet out, holding in, history row, optional reason */
function recordBuy({t, id, name, q, amt, cost, why, unitLabel}){
  const w = walletState(), p = port(), d = todayISO();
  w.bal = Math.round((w.bal - amt) * 100) / 100;
  w.tx.unshift({d, k:'out', a:amt, t, id, q, m:`ซื้อ${t === 'stock' ? 'หุ้น' : t === 'fund' ? 'กองทุน' : 'ทองคำ'} ${name}${q ? ' ' + q + ' ' + unitLabel : ''} (จำลอง)`});
  w.tx = w.tx.slice(0, 80); saveWallet();
  if (t === 'stock'){ const h = p.stocks[id] || {q:0, cost:0}; h.q += q; h.cost += amt; p.stocks[id] = h; }
  if (t === 'fund'){ const h = p.funds[id] || {amt:0}; h.amt += amt; p.funds[id] = h; }
  if (t === 'gold'){ p.gold.w += q; p.gold.cost += amt; }
  savePort();
  if (why && why.trim()){ journal().unshift({d, t, id, name, q, unitLabel, amt, why:why.trim().slice(0, 200), ans:null}); saveJournal(); }
}
function balanceOK(amt){ return walletState().bal >= amt; }
function shortMsg(amt){ return `เงินจำลองไม่พอ ขาดอีก ${nf(amt - walletState().bal)} บาท`; }

/* ---------- shared bits ---------- */
function pageTop(title, chip){ return `<div class="topbar"><button class="back" type="button" data-goback aria-label="กลับ">${BACK_SVG}</button><b class="pftitle">${title}</b>${chip ? `<span class="chip sim">${chip}</span>` : '<span></span>'}</div>`; }
function goBack(){ const b = state.back; go(b ? {...b, back:null} : {screen:'home'}); }
const WHY_OPTS = {stock:['ชอบแบรนด์ ใช้เองทุกวัน', 'อยากได้ปันผล', 'อยากลองซื้อจริงดูก่อน', 'ถือยาวเก็บเงิน'], fund:['ไม่อยากเลือกหุ้นเอง', 'อยากกระจายความเสี่ยง', 'ถือยาวเก็บเงิน'], gold:['เก็บไว้กันเงินเฟ้อ', 'อยากกระจายความเสี่ยง', 'อยากลองซื้อดูก่อน']};
const whyBox = (subject, kind = 'stock') => `<div class="card whybox"><label for="why"><b>ทำไมถึงซื้อ${esc(subject)}</b></label>
  <p class="small muted" style="margin:2px 0 8px">ไม่บังคับ · อีก 30 วันน้องฮูกจะพากลับมาดูว่าเหตุผลนี้ยังจริงไหม</p>
  <div class="quick whyq">${WHY_OPTS[kind].map(x => `<button type="button" data-why="${x}">${x}</button>`).join('')}</div>
  <textarea id="why" rows="2" maxlength="200" placeholder="เช่น ยอดขายยังโต แม้กำไรลด"></textarea></div>`;
function bindWhy(app){ app.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { const t = document.getElementById('why'); t.value = b.dataset.why; t.focus(); })); }
const emptyCard = (title, body, btn, attr) => `<div class="card bempty"><img src="${OWL}" alt="" width="56" height="56"><b>${title}</b><p>${body}</p>${btn ? `<button class="btn" type="button" ${attr}>${btn}</button>` : ''}</div>`;

/* ---------- portfolio: overview + one page per type ---------- */
const PT = [['all', 'ภาพรวม'], ['cash', 'เงินสด'], ['stock', 'หุ้น'], ['fund', 'กองทุน'], ['gold', 'ทองคำ']];
function portTotals(){
  const p = port(), g = LIVE.gold;
  const st = Object.entries(p.stocks).reduce((a, [id, h]) => ({v:a.v + h.q * pxOf(id), c:a.c + h.cost, n:a.n + 1}), {v:0, c:0, n:0});
  const fd = Object.values(p.funds).reduce((a, h) => ({v:a.v + h.amt, c:a.c + h.amt, n:a.n + 1}), {v:0, c:0, n:0});
  const gd = {v:p.gold.w * g.barBuy, c:p.gold.cost, n:p.gold.w > 0 ? 1 : 0};
  return {st, fd, gd, inv:st.v + fd.v + gd.v, cash:walletState().bal};
}
const plHTML = (v, c) => { const d = v - c, pc = c ? d / c * 100 : 0; const k = d > 0.004 ? 'up' : d < -0.004 ? 'down' : 'flat'; return `<span class="chg ${k}">${TRI[k]}<span class="num">${d >= 0 ? '+' : '−'}${nf(Math.abs(d))} (${nf(Math.abs(pc))}%)</span></span>`; };
function txRowHTML(t){
  const ic = t.k === 'in' ? '+' : {stock:'หุ้น', fund:'กอง', gold:'ทอง'}[t.t] || '−';
  const open = t.t === 'stock' && IPOS[t.id] ? `data-open="${t.id}"` : t.t === 'fund' && FUNDS[t.id] ? `data-fund="${t.id}"` : '';
  return `<${open ? 'button type="button"' : 'div'} class="srow txrow ${open ? '' : 'static'}" ${open}><span class="txi ${t.k === 'in' ? 'in' : 'out'}" aria-hidden="true">${ic}</span><span class="sr-id"><b>${esc(t.m)}</b><span class="sub"><em>${fmtD(t.d)} · ${t.k === 'in' ? 'เงินเข้า' : 'เงินออก'}</em></span></span><span class="sr-px"><b class="num ${t.k === 'in' ? 'up' : ''}">${t.k === 'in' ? '+' : '−'}${nf(t.a)}</b> <small>THB</small></span></${open ? 'button' : 'div'}>`;
}
const ACT_IC = {
  topup:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 4v14M4 11h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  stock:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3.5 16l5-5.5 3.5 3 6.5-7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fund:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 9.5L11 4l7 5.5M6 10v6.5M9.3 10v6.5M12.7 10v6.5M16 10v6.5M3.5 18.5h15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gold:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 16h7l-1.5-5h-4zM12 16h7l-1.5-5h-4zM7.5 10h7L13 5H9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  tx:'<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M5 7h12l-3-3M17 15H5l3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
function portScreen(){
  const pt = state.pt || 'all', T = portTotals(), p = port(), g = LIVE.gold, w = walletState(), total = T.inv + T.cash;
  const head = state.back ? pageTop('ทรัพย์สินของฉัน', 'จำลอง') : `<div class="ashead"><h1>ทรัพย์สินของฉัน</h1><span class="chip sim">เงินจำลอง</span></div>`;
  const tabs = `<div class="seg"><div class="track" role="tablist" aria-label="ประเภททรัพย์สิน" style="grid-template-columns:repeat(${PT.length},1fr)">${PT.map(([k, l]) => `<button role="tab" type="button" data-pt="${k}" aria-selected="${pt === k}">${l}</button>`).join('')}</div></div>`;
  let body = '';
  if (pt === 'all'){
    const parts = [['cash', 'เงินสด', T.cash], ['stock', 'หุ้น', T.st.v], ['fund', 'กองทุน', T.fd.v], ['gold', 'ทองคำ', T.gd.v]];
    const bar = total > 0 ? parts.filter(x => x[2] > 0).map(([k, , v]) => `<i class="al-${k}" style="flex:${v}"></i>`).join('') : '<i class="al-cash" style="flex:1"></i>';
    const row = (k, l, o, sub) => `<button type="button" class="ptcard" data-pt="${k}"><span class="pti pti-${k}" aria-hidden="true">${{stock:'หุ้น', fund:'กอง', gold:'ทอง', cash:'฿'}[k]}</span><span class="ptx"><b>${l}</b><small>${sub}</small></span><span class="ptv"><b class="num">฿ ${nf(o.v)}</b>${o.n && k !== 'fund' && k !== 'cash' ? plHTML(o.v, o.c) : `<small>${k === 'cash' ? 'พร้อมใช้ซื้อ' : o.n ? 'ตามเงินที่ลงไป' : 'ยังไม่มี'}</small>`}</span>${CHEV}</button>`;
    const due = journal().filter(e => !e.ans && addDays(e.d, 30) <= todayISO()).length;
    const recent = w.tx.slice(0, 4);
    body = `<div class="pthero"><span class="m">ทรัพย์สินรวม</span><b class="num">฿ ${nf(total)}</b>
        <span class="m num">ลงทุนอยู่ ฿ ${nf(T.inv)}${T.st.c + T.gd.c ? ' · ' : ''}${T.st.c + T.gd.c ? plHTML(T.st.v + T.gd.v, T.st.c + T.gd.c) : ''}</span>
        <div class="albar" aria-hidden="true">${bar}</div>
        <ul class="allegend">${parts.map(([k, l, v]) => `<li><i class="al-${k}"></i>${l} <b class="num">${total ? nf(v / total * 100, 0) : 0}%</b></li>`).join('')}</ul></div>
      <div class="acts" role="group" aria-label="ทำรายการ">
        <button type="button" data-pf-topup>${ACT_IC.topup}<span>เติมเงิน</span></button>
        <button type="button" data-goto="home">${ACT_IC.stock}<span>ซื้อหุ้น</span></button>
        <button type="button" data-goto="funds">${ACT_IC.fund}<span>ซื้อกองทุน</span></button>
        <button type="button" data-buygold>${ACT_IC.gold}<span>ออมทอง</span></button>
        <button type="button" data-gotx>${ACT_IC.tx}<span>ธุรกรรม</span></button></div>
      ${due ? `<button type="button" class="duecard" data-gojournal><b>มี ${due} เหตุผลที่ถึงเวลาทบทวน</b><small>ซื้อไปครบ 30 วันแล้ว ลองเช็กว่าเหตุผลยังจริงอยู่ไหม</small>${CHEV}</button>` : ''}
      <h2 class="ash2">แยกตามประเภท</h2>
      <div class="ptlist">${row('cash', 'เงินสด', {v:T.cash, c:T.cash, n:1}, 'เงินจำลองในบัญชี')}${row('stock', 'หุ้น', T.st, T.st.n ? T.st.n + ' ตัว' : 'ซื้อจากการ์ดหุ้น')}${row('fund', 'กองทุน', T.fd, T.fd.n ? T.fd.n + ' กอง' : 'ซื้อจากหน้ากองทุน')}${row('gold', 'ทองคำ', T.gd, T.gd.n ? nf(p.gold.w, 4) + ' บาททองคำ' : 'ซื้อจากหน้าตลาด > ทอง')}</div>
      <div class="ash2 row2"><h2>รายการล่าสุด</h2><button class="textbtn" type="button" data-gotx>ดูทั้งหมด ${w.tx.length}</button></div>
      <div class="slist">${recent.map(txRowHTML).join('')}</div>
      <div class="ash2 row2"><h2>อื่นๆ</h2></div>
      <div class="group">
        ${mrow('note', 'เหตุผลที่ซื้อ', journal().length + ' รายการ · กลับมาทบทวนทุก 30 วัน', '', 'data-gojournal')}
        ${mrow('quiz', 'เปิดบัญชีหุ้นจริง', `ซื้อจำลอง ${Math.min(3, buyCount())}/3 · ด่านมือใหม่ ${quizPassed() ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน'}`, '', 'data-goopen')}
      </div>
      <p class="disclaimer" style="padding:0 20px">มูลค่าหุ้นคิดจากราคา ณ ${LIVE.asof} ทองคิดจากราคารับซื้อของสมาคมค้าทองคำ ${g.t} กองทุนแสดงตามเงินที่ลงไปเพราะเดโมยังไม่มีราคา NAV รายวัน ทุกอย่างเป็นการจำลอง</p>`;
  } else if (pt === 'cash'){
    const ins = w.tx.filter(t => t.k === 'in');
    body = `<div class="ptsum"><span>เงินสดพร้อมลงทุน</span><b class="num">฿ ${nf(T.cash)}</b><small>เติมไปทั้งหมด ฿ ${nf(ins.reduce((a, t) => a + t.a, 0))} · ใช้ซื้อไปแล้ว ฿ ${nf(w.tx.filter(t => t.k === 'out').reduce((a, t) => a + t.a, 0))}</small></div>
      <div class="bbtns" style="margin:0 16px"><button class="btn" type="button" data-pf-topup>เติมเงินจำลอง</button><button class="ghostbtn" type="button" data-gotx>ธุรกรรมทั้งหมด</button></div>
      <div class="ash2 row2"><h2>เงินเข้า-ออกล่าสุด</h2></div>
      <div class="slist">${w.tx.slice(0, 8).map(txRowHTML).join('')}</div>
      <p class="disclaimer" style="padding:0 20px">เงินจำลองเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่มีเงินจริงเข้าหรือออก</p>`;
  } else if (pt === 'stock'){
    const ids = Object.keys(p.stocks);
    body = ids.length ? `<div class="ptsum"><span>มูลค่าหุ้นทั้งหมด</span><b class="num">฿ ${nf(T.st.v)}</b>${plHTML(T.st.v, T.st.c)}</div>
      <div class="slist">${ids.map(id => { const h = p.stocks[id], s = IPOS[id], v = h.q * pxOf(id);
        return `<button type="button" class="srow hold" data-open="${id}"><span class="sr-id"><b>${s.ticker} <small class="muted">${fmt(h.q)} หุ้น</small></b><span class="sub"><em>${esc(s.brand.split(' · ')[0])} · ทุนเฉลี่ย ${nf(h.cost / h.q)}</em></span></span><span class="hv"><b class="num">${nf(v)} <small>THB</small></b>${plHTML(v, h.cost)}</span>${CHEV}</button>`; }).join('')}</div>
      <p class="disclaimer" style="padding:0 20px">ราคา ณ ${LIVE.asof} ไม่ใช่เรียลไทม์ ทุนรวมค่าธรรมเนียมจำลองแล้ว</p>`
      : emptyCard('ยังไม่มีหุ้นในพอร์ต', 'เปิดการ์ดหุ้นที่สนใจ อ่าน 6 เรื่องที่ควรรู้ แล้วลองซื้อจำลองดู', 'เลือกหุ้นที่หน้าแรก', 'data-goto="home"');
  } else if (pt === 'fund'){
    const ids = Object.keys(p.funds);
    body = ids.length ? `<div class="ptsum"><span>เงินที่ลงในกองทุน</span><b class="num">฿ ${nf(T.fd.v)}</b><small>มูลค่าจริงขึ้นกับราคา NAV ของแต่ละกอง</small></div>
      <div class="slist">${ids.map(id => { const f = FUNDS[id], h = p.funds[id];
        return `<button type="button" class="srow hold" data-fund="${id}"><span class="sr-id"><b>${f.code}</b><span class="sub"><em>${esc(f.amc)} · เสี่ยง ${f.risk || '–'}/8</em></span></span><span class="hv"><b class="num">${nf(h.amt)} <small>THB</small></b><small class="muted">เงินที่ลงไป</small></span>${CHEV}</button>`; }).join('')}</div>
      <p class="disclaimer" style="padding:0 20px">เดโมยังไม่มีราคา NAV รายวัน จึงแสดงเป็นเงินที่ลงไป ในเวอร์ชันจริงจะแสดงจำนวนหน่วยและมูลค่าล่าสุดจาก บลจ.</p>`
      : emptyCard('ยังไม่มีกองทุนในพอร์ต', 'กองทุนดัชนีซื้อทีเดียวได้หุ้นหลายสิบตัว ลองดูที่แท็บกองทุน', 'ไปหน้ากองทุน', 'data-goto="funds"');
  } else {
    body = p.gold.w > 0 ? `<div class="ptsum"><span>ทองคำแท่ง 96.5%</span><b class="num">${nf(p.gold.w, 4)} บาททองคำ</b><small class="num">ประมาณ ${nf(p.gold.w * GOLD_G)} กรัม</small></div>
      <div class="card" style="margin:0 16px">
        <div class="metric"><span>เงินที่ซื้อไป</span><b class="num">${nf(p.gold.cost)} บาท</b></div>
        <div class="metric"><span>ถ้าขายคืนตอนนี้ (ราคารับซื้อ ${nf(g.barBuy, 0)})</span><b class="num">${nf(T.gd.v)} บาท</b></div>
        <div class="metric"><span>กำไร/ขาดทุน</span>${plHTML(T.gd.v, T.gd.c)}</div>
        <p class="small muted" style="margin:10px 0 0">ราคาซื้อกับราคาขายคืนต่างกัน ${nf(g.barSell - g.barBuy, 0)} บาทต่อบาททองคำ ซื้อแล้วขายคืนทันทีจึงขาดทุนเท่าส่วนต่างนี้</p></div>
      <p class="disclaimer" style="padding:0 20px">ราคาจากสมาคมค้าทองคำ ประกาศครั้งที่ ${g.no} · ${g.t}</p>`
      : emptyCard('ยังไม่มีทองในพอร์ต', 'ทองซื้อเป็นเงินบาทได้ ราคาตามประกาศสมาคมค้าทองคำ', 'ไปดูราคาทอง', 'data-mkt="gold"');
  }
  return head + tabs + body;
}
/* ---------- transactions ---------- */
const TXF = [['all', 'ทั้งหมด'], ['buy', 'ซื้อ'], ['in', 'เติมเงิน']];
function txScreen(){
  const w = walletState(), f = state.txf || 'all';
  const rows = w.tx.filter(t => f === 'all' || (f === 'buy' ? t.k === 'out' : t.k === 'in'));
  const ic = t => t.k === 'in' ? '+' : {stock:'หุ้น', fund:'กอง', gold:'ทอง'}[t.t] || '−';
  let last = '', html = '';
  rows.forEach((t, i) => {
    if (t.d !== last){ html += `${i ? '</div>' : ''}<h3 class="txday">${fmtD(t.d)}</h3><div class="slist">`; last = t.d; }
    const open = t.t === 'stock' && IPOS[t.id] ? `data-open="${t.id}"` : t.t === 'fund' && FUNDS[t.id] ? `data-fund="${t.id}"` : '';
    html += `<${open ? 'button type="button"' : 'div'} class="srow txrow ${open ? '' : 'static'}" ${open}><span class="txi ${t.k === 'in' ? 'in' : 'out'}" aria-hidden="true">${ic(t)}</span><span class="sr-id"><b>${esc(t.m)}</b><span class="sub"><em>${t.k === 'in' ? 'เงินเข้า' : 'เงินออก'}</em></span></span><span class="sr-px"><b class="num ${t.k === 'in' ? 'up' : ''}">${t.k === 'in' ? '+' : '−'}${nf(t.a)}</b> <small>THB</small></span></${open ? 'button' : 'div'}>`;
  });
  if (rows.length) html += '</div>';
  const inSum = w.tx.filter(t => t.k === 'in').reduce((s, t) => s + t.a, 0), outSum = w.tx.filter(t => t.k === 'out').reduce((s, t) => s + t.a, 0);
  return pageTop('ธุรกรรม', 'จำลอง') + `
    <div class="txsum"><div><span>เงินเข้า</span><b class="num up">+${nf(inSum)}</b></div><div><span>ซื้อไปแล้ว</span><b class="num">−${nf(outSum)}</b></div><div><span>คงเหลือ</span><b class="num">${nf(w.bal)}</b></div></div>
    <div class="cats" role="group" aria-label="กรองธุรกรรม">${TXF.map(([k, l]) => `<button type="button" data-txf="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    ${rows.length ? html : emptyCard('ยังไม่มีรายการ', f === 'buy' ? 'ซื้อหุ้น กองทุน หรือทองจำลองแล้วรายการจะขึ้นที่นี่' : 'ยังไม่มีรายการในหมวดนี้')}
    <p class="disclaimer">ทุกรายการเป็นการจำลอง เก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่มีเงินจริงเข้าหรือออก</p>`;
}

/* ---------- fund buy ---------- */
function fundBuyScreen(f){
  const st = fundStatus(f), closed = st && st.s !== 'open', min = f.min || DEMO_MIN, amt = state.famt ?? Math.max(min, 1000);
  if (state.fdone) return pageTop('ซื้อกองทุน', 'จำลอง') + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>ส่งคำสั่งซื้อกองทุนจำลองแล้ว</h3><p class="num">${f.code} ${nf(state.fdone)} บาท</p><p class="small muted">กองทุนจริงจะได้หน่วยลงทุนตามราคา NAV ของวันทำการถัดไป เดโมนี้ไม่ได้ส่งคำสั่งจริง</p><button class="btn" type="button" data-goport="fund">ดูพอร์ตกองทุน</button><button class="textbtn" type="button" data-goback>กลับไปหน้ากองทุน</button></div></div>`;
  return pageTop('ซื้อกองทุน', 'จำลอง') + `
    <div class="buyhead"><div class="m">${esc(f.amc)} · ${f.kind}</div><h2>ซื้อ ${f.code}</h2><div class="price"><span>${esc(f.name)}</span></div></div>
    <div class="buywrap">
      ${closed ? `<div class="card"><b>${st.label}</b><p class="small" style="margin:4px 0 0">กองนี้ซื้อได้เฉพาะช่วงเสนอขาย ${fmtP(f)} ตอนนี้จึงยังซื้อไม่ได้</p></div>` : ''}
      <div class="card riskline"><b>ความเสี่ยงระดับ ${f.risk || '–'} จาก 8</b><span>${esc(RISK_TXT[f.risk] || 'ดูระดับความเสี่ยงในหนังสือชี้ชวน')}</span></div>
      <div class="card"><label for="famt"><b>จำนวนเงิน (บาท)</b></label>
        <div class="amtinput"><span>฿</span><input id="famt" type="number" inputmode="numeric" min="${min}" step="1" value="${amt}" ${closed ? 'disabled' : ''}></div>
        <div class="quick">${[min, 1000, 2000].filter((x, i, a) => a.indexOf(x) === i).map(x => `<button type="button" data-famt="${x}" ${closed ? 'disabled' : ''}>${x.toLocaleString('en-US')}</button>`).join('')}</div>
        <p class="hintline" id="famthint">${f.min ? `ขั้นต่ำของกองนี้ ${f.min.toLocaleString('en-US')} บาท` : `เดโมตั้งขั้นต่ำ ${DEMO_MIN} บาท ขั้นต่ำจริงดูหนังสือชี้ชวน`} · มีเงินจำลอง ${nf(walletState().bal)} บาท</p></div>
      ${closed ? '' : whyBox(' ' + f.code, 'fund')}
      <label class="ack"><input type="checkbox" id="fack" ${closed ? 'disabled' : ''}><span>ฉันเข้าใจว่ากองทุนไม่ได้รับประกันผลตอบแทน อาจได้เงินคืนน้อยกว่าที่ลงไป และควรอ่านหนังสือชี้ชวนก่อน</span></label>
      <button class="btn confirm" type="button" id="fgo" disabled>ส่งคำสั่งซื้อจำลอง</button>
      <p class="disclaimer" style="padding:0;margin:0">ไม่มีค่าธรรมเนียมในเดโม กองทุนจริงอาจมีค่าธรรมเนียมขายตามที่ บลจ. กำหนด ข้อมูลนี้ไม่ใช่คำแนะนำการลงทุน</p>
    </div>`;
}
function bindFundBuy(app){
  const f = FUNDS[state.fund], inp = document.getElementById('famt'); if (!inp) return;
  const min = f.min || DEMO_MIN, ack = document.getElementById('fack'), btn = document.getElementById('fgo'), hint = document.getElementById('famthint');
  const paint = () => { const v = Math.round(+inp.value || 0); state.famt = v; const ok = v >= min && balanceOK(v);
    hint.textContent = v < min ? `ขั้นต่ำ ${min.toLocaleString('en-US')} บาท` : !balanceOK(v) ? shortMsg(v) : `หลังซื้อเหลือเงินจำลอง ${nf(walletState().bal - v)} บาท`;
    hint.classList.toggle('bad', !ok); btn.disabled = !(ok && ack.checked); };
  inp.addEventListener('input', paint); ack.addEventListener('change', paint);
  app.querySelectorAll('[data-famt]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.famt; paint(); }));
  btn.addEventListener('click', () => { const v = Math.round(+inp.value); recordBuy({t:'fund', id:f.id, name:f.code, amt:v, why:document.getElementById('why').value}); state.fdone = v; rerender(); });
  bindWhy(app); paint();
}

/* ---------- gold buy ---------- */
function goldBuyScreen(){
  const g = LIVE.gold, amt = state.gamt ?? 1000;
  if (state.gdone) return pageTop('ซื้อทองคำ', 'จำลอง') + `<div class="buywrap"><div class="card done">${DONE_SVG}<h3>ซื้อทองคำจำลองแล้ว</h3><p class="num">${nf(state.gdone.q, 4)} บาททองคำ · ${nf(state.gdone.a)} บาท</p><button class="btn" type="button" data-goport="gold">ดูพอร์ตทองคำ</button><button class="textbtn" type="button" data-goback>กลับไปหน้าตลาด</button></div></div>`;
  return pageTop('ซื้อทองคำ', 'จำลอง') + `
    <div class="buyhead"><div class="m">ทองคำแท่ง 96.5% · สมาคมค้าทองคำ ${g.t}</div><h2>ออมทอง</h2><div class="price"><b class="num">${nf(g.barSell, 0)}</b><span>บาท ต่อ 1 บาททองคำ (ราคาขายออก)</span></div></div>
    <div class="buywrap">
      <div class="card"><label for="gamt"><b>ซื้อเป็นเงิน (บาท)</b></label>
        <div class="amtinput"><span>฿</span><input id="gamt" type="number" inputmode="numeric" min="${DEMO_MIN}" step="1" value="${amt}"></div>
        <div class="quick">${[500, 1000, 2000].map(x => `<button type="button" data-gamt="${x}">${x.toLocaleString('en-US')}</button>`).join('')}</div>
        <p class="hintline" id="gamthint"></p></div>
      <div class="card"><div class="metric"><span>ได้ทอง</span><b class="num" id="gw"></b></div><div class="metric"><span>ถ้าขายคืนทันที (ราคารับซื้อ ${nf(g.barBuy, 0)})</span><b class="num" id="gback"></b></div>
        <p class="small muted" style="margin:8px 0 0">ราคาซื้อสูงกว่าราคาขายคืน ${nf(g.barSell - g.barBuy, 0)} บาทต่อบาททองคำ ราคาทองต้องขึ้นเกินส่วนต่างนี้ก่อนถึงจะเริ่มกำไร</p></div>
      ${whyBox('ทอง', 'gold')}
      <label class="ack"><input type="checkbox" id="gack"><span>ฉันเข้าใจว่าราคาทองขึ้นลงได้ และซื้อแล้วขายคืนทันทีจะขาดทุนจากส่วนต่างราคา</span></label>
      <button class="btn confirm" type="button" id="ggo" disabled>ซื้อทองจำลอง</button>
      <p class="disclaimer" style="padding:0;margin:0">เดโมตั้งขั้นต่ำ ${DEMO_MIN} บาท ราคาเป็นราคาประกาศ ไม่ใช่ราคาซื้อขายจริงของร้านทอง ข้อมูลนี้ไม่ใช่คำแนะนำการลงทุน</p>
    </div>`;
}
function bindGoldBuy(app){
  const inp = document.getElementById('gamt'); if (!inp) return;
  const g = LIVE.gold, ack = document.getElementById('gack'), btn = document.getElementById('ggo'), hint = document.getElementById('gamthint');
  const paint = () => { const v = Math.round(+inp.value || 0); state.gamt = v; const w = v / g.barSell, ok = v >= DEMO_MIN && balanceOK(v);
    document.getElementById('gw').textContent = `${nf(w, 4)} บาททองคำ (${nf(w * GOLD_G)} กรัม)`;
    document.getElementById('gback').textContent = `${nf(w * g.barBuy)} บาท`;
    hint.textContent = v < DEMO_MIN ? `ขั้นต่ำ ${DEMO_MIN} บาท` : !balanceOK(v) ? shortMsg(v) : `มีเงินจำลอง ${nf(walletState().bal)} บาท`;
    hint.classList.toggle('bad', !ok); btn.disabled = !(ok && ack.checked); };
  inp.addEventListener('input', paint); ack.addEventListener('change', paint);
  app.querySelectorAll('[data-gamt]').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.gamt; paint(); }));
  btn.addEventListener('click', () => { const v = Math.round(+inp.value), w = Math.round(v / g.barSell * 1e4) / 1e4; recordBuy({t:'gold', id:'gold', name:'ทองคำแท่ง', q:w, unitLabel:'บาททองคำ', amt:v, why:document.getElementById('why').value}); state.gdone = {q:w, a:v}; rerender(); });
  bindWhy(app); paint();
}
const DONE_SVG = '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--good-soft)"/><path d="M17 29l7.5 7.5L39 21" fill="none" stroke="var(--good)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ---------- quiz before the first simulated buy ---------- */
const QUIZ = [
  {q:'หุ้นบริษัทใหญ่ ราคาลงจนเราขาดทุนได้ไหม', a:['ได้ ราคาหุ้นทุกตัวขึ้นลงได้', 'ไม่ได้ บริษัทใหญ่ปลอดภัย'], ok:0, ex:'ถูกต้อง บริษัทใหญ่ก็ราคาลงได้ อย่าง CBG ในรอบ 1 ปีถึง ส.ค. 2568 ราคาเคยลงจาก 82 บาทเหลือ 46.50 บาท'},
  {q:'ซื้อหุ้นต่ำกว่า 100 หุ้น เรียกว่าอะไร', a:['หุ้นปันผล', 'หุ้นเศษ (odd lot)', 'หุ้นกู้'], ok:1, ex:'ใช่ ต่ำกว่า 100 หุ้นคือหุ้นเศษ ซื้อขายแยกกระดาน ราคาอาจต่างจากกระดานหลักเล็กน้อย'},
  {q:'กำไรโตเพราะรายการพิเศษครั้งเดียว ควรคิดยังไง', a:['แปลว่าบริษัทโตแน่นอน', 'ปีหน้าอาจไม่เกิดซ้ำ ควรดูกำไรปกติด้วย'], ok:1, ex:'ใช่ อย่าง OSP กำไรตามงบปี 2568 โต 124% แต่กำไรปกติโต 15% ส่วนต่างมาจากรายการพิเศษ'}
];
function quizScreen(){
  const i = state.qi || 0, done = i >= QUIZ.length;
  const bar = `<div class="qbar" aria-hidden="true">${QUIZ.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
  if (done) return pageTop('ด่านมือใหม่') + `<div class="quiz qdone"><img src="${OWL}" alt="" width="96" height="96"><span class="chip c-good">ได้ป้าย "ผ่านด่านมือใหม่"</span><h2>ผ่านแล้ว 3 จาก 3</h2><p>ต่อไปซื้อจำลองได้เลย ป้ายนี้จะขึ้นที่หน้าโปรไฟล์</p><button class="btn" type="button" data-quizgo>${state.quizNext ? 'ไปซื้อจำลองต่อ' : 'กลับ'}</button></div>`;
  const Q = QUIZ[i], ans = state.qa;
  return pageTop('ด่านมือใหม่ 3 ข้อ') + `<div class="quiz">
    <p class="small muted" style="margin:0 0 10px">ก่อนซื้อจำลองครั้งแรก ตอบให้ถูก 3 ข้อ ใช้เวลาไม่ถึง 1 นาที</p>${bar}
    <small class="muted">ข้อ ${i + 1} จาก ${QUIZ.length}</small><h2>${Q.q}</h2>
    <div class="qopts" role="group" aria-label="ตัวเลือก">${Q.a.map((a, k) => `<button type="button" data-qa="${k}" class="${ans === k ? (k === Q.ok ? 'right' : 'wrong') : ''}" ${ans === Q.ok ? 'disabled' : ''}>${a}</button>`).join('')}</div>
    ${ans != null ? `<p class="qex ${ans === Q.ok ? 'ok' : 'no'}" role="status">${ans === Q.ok ? Q.ex : 'ยังไม่ใช่ ลองอีกครั้งนะ'}</p>` : ''}
    ${ans === Q.ok ? `<button class="btn" type="button" data-qnext>${i < QUIZ.length - 1 ? 'ข้อต่อไป' : 'ดูผล'}</button>` : ''}</div>`;
}

/* ---------- journal ---------- */
function journalScreen(){
  const j = journal(), today = todayISO();
  const card = (e, i) => { const due = addDays(e.d, 30), ready = due <= today || state.jdemo;
    return `<div class="card jcard ${ready && !e.ans ? 'due' : ''}"><div class="jtop"><b>${esc(e.name)}${e.q ? ' · ' + (e.t === 'gold' ? nf(e.q, 4) : fmt(e.q)) + ' ' + (e.unitLabel || '') : ''}</b><span class="chip ${e.ans ? 'c-good' : ready ? 'c-warn' : 'c-info'}">${e.ans ? 'ทบทวนแล้ว' : ready ? 'ถึงเวลาทบทวน' : 'ทบทวน ' + fmtD(due)}</span></div>
      <small class="muted">ซื้อจำลอง ${fmtD(e.d)} · ${nf(e.amt)} บาท</small><p class="jwhy">"${esc(e.why)}"</p>
      ${e.ans ? `<p class="small" style="margin:0">คำตอบของคุณ: <b>${esc(e.ans)}</b></p>` : ready ? `<b class="small">เหตุผลนี้ยังจริงอยู่ไหม</b><div class="quick">${['ยังจริงอยู่', 'เปลี่ยนไปแล้ว', 'ไม่แน่ใจ'].map(a => `<button type="button" data-jans="${i}" data-v="${a}">${a}</button>`).join('')}</div>` : ''}
      ${e.t === 'stock' && IPOS[e.id] ? `<button class="textbtn" type="button" data-open="${e.id}">เปิดการ์ด ${IPOS[e.id].ticker} ดูว่ามีอะไรเปลี่ยน</button>` : ''}</div>`; };
  const pending = j.filter(e => !e.ans && addDays(e.d, 30) > today).length;
  return pageTop('เหตุผลที่ซื้อ') + `<p class="ftintro">เขียนไว้ตอนซื้อ แล้วกลับมาเช็กว่ายังจริงอยู่ไหม ช่วยให้ไม่ซื้อหรือขายตามกระแส</p>
    ${j.length ? `<div class="jlist">${j.map(card).join('')}</div>${pending && !state.jdemo ? `<button class="ghostbtn" type="button" data-jdemo style="margin:12px 16px 0">ลองทบทวนตอนนี้เลย (โหมดเดโม)</button>` : ''}`
      : emptyCard('ยังไม่มีเหตุผลที่บันทึกไว้', 'ตอนซื้อจำลอง ลองเขียนสั้นๆ ว่าทำไมถึงซื้อ แล้วจะขึ้นที่นี่')}
    <p class="disclaimer">เก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น</p>`;
}

/* ---------- open a real account ---------- */
function openScreen(){
  const n = Math.min(3, buyCount()), q = quizPassed(), ok = n >= 3 && q;
  return pageTop('เปิดบัญชีหุ้นจริง') + `<div class="openw">
    <div class="card openstat ${ok ? 'ok' : ''}"><img src="${OWL}" alt="" width="44" height="44"><div><b>${ok ? 'ฝึกครบแล้ว พร้อมไปต่อ' : 'ฝึกให้ครบก่อน'}</b>
      <ul class="small"><li class="${n >= 3 ? 'y' : ''}">ซื้อจำลอง ${n}/3 ครั้ง</li><li class="${q ? 'y' : ''}">ผ่านด่านมือใหม่ ${q ? '✓' : ''}</li></ul></div></div>
    <h3 class="fh">เปิดบัญชีหุ้นจริงต้องมีอะไร</h3>
    <ol class="steps2"><li><b>บัตรประชาชน</b><span>อายุ 20 ปีขึ้นไป ถ้าต่ำกว่านั้นต้องให้ผู้ปกครองยินยอม</span></li><li><b>บัญชีธนาคารชื่อตัวเอง</b><span>ไว้ตัดเงินตอนซื้อ และรับเงินตอนขายหรือได้ปันผล</span></li><li><b>แบบประเมินความเสี่ยง (Suitability Test)</b><span>ตามที่ ก.ล.ต. กำหนด ช่วยบอกว่าการลงทุนแบบไหนเหมาะกับเรา</span></li></ol>
    <p class="small muted" style="margin:0 20px">ขั้นตอนจริงเป็นไปตามที่ บล.ทรีนีตี้ กำหนด · พอร์ตจำลองในแอปไม่ย้ายไปบัญชีจริง</p>
    <div class="card warnbox"><b>ยังไม่ต้องรีบ</b> ฝึกในแอปต่อได้ไม่จำกัด เงินจริงควรเป็นเงินที่ไม่ต้องใช้ในเร็วๆ นี้</div>
    <div class="openbtns">${ok ? `<a class="btn" href="https://www.trinitythai.com/" target="_blank" rel="noopener">ไปเว็บ บล.ทรีนีตี้</a>` : `<button class="btn" type="button" disabled>ปลดล็อกเมื่อฝึกครบ</button>`}<button class="ghostbtn" type="button" data-goto="home">ฝึกในแอปต่อ</button></div></div>`;
}

/* ---------- compare two stocks ---------- */
const ST_TXT = {crit:['รุนแรง', 'crit'], warn:['ควรระวัง', 'warn'], ok:['ไม่พบ', 'good'], na:['ยังไม่มีข้อมูล', 'na']};
function cmpCol(s){
  const q = LIVE.th[s.ticker] || {}, f = s.fin, n = f.profit.length, last = f.profit[n - 1], prev = n > 1 ? f.profit[n - 2] : null, g = prev ? (last / prev - 1) * 100 : null;
  const ix = Object.values(INDEXES).filter(x => x.stocks.includes(s.id)).map(x => x.name).join(' · ') || 'ไม่อยู่ใน SET50/100/HD';
  const h = HOLDERS[s.id], st = k => { const [t, c] = ST_TXT[s.checks[k]]; return `<span class="st st-${c}">${t}</span>`; };
  return {
    price: q.l ? `${nf(q.l)} <small>${q.p > 0 ? '+' : ''}${nf(q.p)}%</small>` : nf(s.simPrice),
    pe: q.pe ? nf(q.pe) + ' เท่า' : '<span class="st st-na">ไม่มีข้อมูล</span>',
    dy: q.dy ? nf(q.dy) + '%' : '<span class="st st-na">ไม่มีข้อมูล</span>',
    profit: `${f.est && f.est.includes(n - 1) ? '≈' : ''}${fmt(last)} ลบ.<br><small>${f.title || 'กำไรสุทธิ'} ${f.labels[n - 1]}</small>`,
    growth: g === null ? '<span class="st st-na">ไม่มีปีก่อนให้เทียบ</span>' : `<span class="st st-${g < 0 ? 'crit' : 'good'}">${g > 0 ? '+' : ''}${nf(g, 1)}%</span>`,
    found: `<b>${foundCount(s)}</b> จาก 6`,
    swing: st('swing'), debt: st('debt'), oneoff: st('oneoff'), ix,
    holder: h ? `${esc(h.list[0][0])} <small>${nf(h.list[0][1])}%</small>` : '<span class="st st-na">ไม่มีข้อมูล</span>'
  };
}
function compareScreen(){
  const a = IPOS[state.cmpA] || IPOS.cbg, ids = Object.keys(IPOS).filter(id => id !== a.id), b = IPOS[state.cmpB] && state.cmpB !== a.id ? IPOS[state.cmpB] : IPOS[a.id === 'osp' ? 'cbg' : (a.cat === 'food' ? 'osp' : ids[0])];
  const A = cmpCol(a), B = cmpCol(b);
  const rows = [['price', 'ราคาล่าสุด'], ['pe', 'P/E (ราคาเทียบกำไร)'], ['dy', 'ปันผลตอบแทนต่อปี'], ['profit', 'กำไรปีล่าสุด'], ['growth', 'กำไรโตจากปีก่อน'], ['found', 'เรื่องที่ควรรู้'], ['swing', 'ราคาเหวี่ยงแรง'], ['oneoff', 'กำไรมีรายการพิเศษ'], ['debt', 'หนี้สูง'], ['ix', 'อยู่ในดัชนี'], ['holder', 'ผู้ถือหุ้นอันดับ 1']];
  return pageTop('เทียบหุ้น') + `
    <div class="cmphead"><button type="button" class="cmpa" data-open="${a.id}"><b>${a.ticker}</b><small>${esc(a.brand.split(' · ')[0])}</small></button>
      <label class="cmpb"><span class="sr">เลือกหุ้นที่จะเทียบ</span><select id="cmpsel">${ids.map(id => `<option value="${id}" ${id === b.id ? 'selected' : ''}>${IPOS[id].ticker} · ${esc(IPOS[id].brand.split(' · ')[0])}</option>`).join('')}</select></label></div>
    <div class="cmptable">${rows.map(([k, l]) => `<div class="cmprow"><span class="cl">${l}</span><span>${A[k]}</span><span>${B[k]}</span></div>`).join('')}</div>
    <div class="card owlnote"><img src="${OWL}" alt="" width="36" height="36"><p>น้องฮูกไม่บอกว่าตัวไหนดีกว่า ตัวเลขชุดเดียวกันอาจเหมาะกับคนหนึ่งแต่ไม่เหมาะกับอีกคน ลองถามตัวเองว่าอยากได้อะไรจากหุ้นตัวนี้ เช่น ปันผล หรือการเติบโต</p></div>
    <p class="disclaimer">ราคา P/E และปันผลตอบแทนจาก SET ณ ${LIVE.asof} กำไรจากงบที่การ์ดแต่ละใบอ้างอิง ปีที่มีเครื่องหมาย ≈ คือตัวเลขประมาณ ไม่ใช่คำแนะนำการลงทุน</p>`;
}

/* ---------- share a card as an image ---------- */
function shareScreen(ipo){
  const n = foundCount(ipo), sg = ipo.signals.slice(0, 3).map(s => s.title), strong = ipo.strengths.slice(0, 3 - sg.length);
  return pageTop('แชร์การ์ด') + `<div class="sharew">
    <div class="storyprev" role="img" aria-label="ตัวอย่างรูปการ์ด ${ipo.ticker} สำหรับ Story">
      <div class="sp-b"><img src="${MARK}" alt="" width="22" height="22"><b>Trinity 2.0</b></div>
      <small>${esc(ipo.brand.split(' · ')[0])} · ${ipo.ticker} · ${esc(ipo.when)}</small>
      <b class="sp-t">${esc(ipo.summary.split(' ').slice(0, 12).join(' '))}</b>
      <div class="sp-r">${ring(ipo, 64)}<span>เจอเรื่องที่ควรรู้ ${n} จาก 6 เรื่อง</span></div>
      <ul>${sg.map(x => `<li class="w">${esc(x)}</li>`).join('')}${strong.map(x => `<li class="s">${esc(x)}</li>`).join('')}</ul>
      <div class="sp-f"><img src="${OWL}" alt="" width="32" height="32"><small>ไม่ใช่คำแนะนำการลงทุน · ที่มา ${esc(ipo.fin.src.split(' (')[0])}</small></div>
    </div>
    <p class="small muted" style="text-align:center;margin:12px 20px 0">รูปขนาด Story 9:16 · ไม่มีข้อมูลพอร์ตหรือยอดเงินของคุณ</p>
    <div class="openbtns"><button class="ghostbtn" type="button" data-savepng>บันทึกรูป</button><button class="btn" type="button" data-sharepng>แชร์ไป Story</button></div></div>`;
}
function wrapLines(ctx, text, maxW){
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('th', {granularity:'word'}).segment(text)].map(s => s.segment) : text.split('');
  const lines = []; let cur = '';
  seg.forEach(w => { if (ctx.measureText(cur + w).width > maxW && cur){ lines.push(cur.trim()); cur = w; } else cur += w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
async function storyPNG(ipo){
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const font = (w, s, f) => `${w} ${s}px ${f === 'd' ? "'Bai Jamjuree'" : "'IBM Plex Sans Thai'"}, sans-serif`;
  try { await document.fonts.ready; } catch(e){}
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  x.fillStyle = '#F3F3F1'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(70, 140, W - 140, H - 280, 48); x.fill();
  const m = await img(MARK), o = await img(OWL); if (m) x.drawImage(m, 130, 200, 72, 72);
  x.fillStyle = '#111'; x.font = font(700, 48, 'd'); x.fillText('Trinity 2.0', 220, 252);
  x.fillStyle = '#6E6E6A'; x.font = font(500, 34); x.fillText(`${ipo.brand.split(' · ')[0]} · ${ipo.ticker} · ${ipo.when}`, 130, 360);
  x.fillStyle = '#111'; x.font = font(700, 64, 'd'); let y = 460;
  wrapLines(x, ipo.summary, W - 260).slice(0, 4).forEach(l => { x.fillText(l, 130, y); y += 84; });
  const n = foundCount(ipo); y += 40; x.lineWidth = 28; x.strokeStyle = '#EEEEEA'; x.beginPath(); x.arc(230, y + 100, 90, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = n ? '#B3261E' : '#1A7343'; x.beginPath(); x.arc(230, y + 100, 90, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(n, .3) / 6); x.stroke();
  x.fillStyle = '#111'; x.font = font(700, 56, 'd'); x.textAlign = 'center'; x.fillText(`${n}/6`, 230, y + 120); x.textAlign = 'left';
  x.font = font(600, 40); wrapLines(x, `เจอเรื่องที่ควรรู้ ${n} จาก 6 เรื่องก่อนซื้อ`, 560).forEach((l, i) => x.fillText(l, 370, y + 90 + i * 54));
  y += 290; x.font = font(500, 38);
  [...ipo.signals.slice(0, 3).map(s => ['!', s.title, '#B3261E']), ...ipo.strengths.slice(0, Math.max(0, 3 - ipo.signals.length)).map(s => ['+', s, '#1A7343'])].forEach(([k, t, col]) => {
    x.fillStyle = col; x.font = font(700, 40); x.fillText(k, 130, y); x.fillStyle = '#2B2B28'; x.font = font(500, 38);
    wrapLines(x, t, W - 320).slice(0, 2).forEach((l, i) => x.fillText(l, 180, y + i * 52)); y += 140; });
  if (o) x.drawImage(o, 130, H - 420, 120, 120);
  x.fillStyle = '#6E6E6A'; x.font = font(500, 32); x.fillText('ไม่ใช่คำแนะนำการลงทุน', 280, H - 370); x.fillText('ข้อมูลจากงบและข่าวที่เผยแพร่ · Trinity 2.0', 280, H - 325);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
async function savePNG(ipo, share){
  const blob = await storyPNG(ipo); if (!blob){ toast('สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
  const file = new File([blob], `trinity-${ipo.ticker}.png`, {type:'image/png'});
  if (share && navigator.canShare && navigator.canShare({files:[file]})){ try { await navigator.share({files:[file], title:`${ipo.ticker} · Trinity 2.0`}); return; } catch(e){ if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(share ? 'เครื่องนี้แชร์ตรงไม่ได้ บันทึกรูปไว้แล้ว เปิดแอป IG แล้วเลือกรูปนี้ได้เลย' : 'บันทึกรูปแล้ว');
}

/* ---------- router hooks ---------- */
const PORT_SCREENS = {port:portScreen, tx:txScreen, fundbuy:() => fundBuyScreen(FUNDS[state.fund]), goldbuy:goldBuyScreen, quiz:quizScreen, journal:journalScreen, open:openScreen, compare:compareScreen, share:() => shareScreen(IPOS[state.ipo])};
function bindPort(app){
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => fn(b, e)));
  on('[data-goback]', goBack);
  on('[data-pt]', b => { state.pt = b.dataset.pt; rerender(); });
  on('[data-txf]', b => { state.txf = b.dataset.txf; rerender(true); });
  on('[data-goport]', b => go({screen:'port', pt:b.dataset.goport, back:null}));
  on('[data-pf-topup]', () => go({screen:'profile', pf:'topup'}));
  on('[data-gotx]', () => go({screen:'tx', txf:'all', back:{screen:state.screen, pf:state.pf}}));
  on('[data-mkt]', b => go({screen:'market', mt:b.dataset.mkt}));
  on('[data-watchs]', b => { toggleWatchS(b.dataset.watchs); rerender(true); });
  on('[data-compare]', b => go({screen:'compare', cmpA:b.dataset.compare, cmpB:null, back:{screen:'ipo', ipo:b.dataset.compare, tab:state.tab}}));
  on('[data-share]', b => go({screen:'share', ipo:b.dataset.share, back:{screen:'ipo', ipo:b.dataset.share, tab:state.tab}}));
  on('[data-savepng]', () => savePNG(IPOS[state.ipo], false));
  on('[data-sharepng]', () => savePNG(IPOS[state.ipo], true));
  on('[data-buyfund]', b => startBuy({screen:'fundbuy', fund:b.dataset.buyfund, famt:null, fdone:0, back:{screen:'fund', fund:b.dataset.buyfund}}));
  on('[data-buygold]', () => startBuy({screen:'goldbuy', gamt:null, gdone:null, back:{screen:'market', mt:'gold'}}));
  on('[data-goopen]', () => go({screen:'open', back:{screen:state.screen, pf:state.pf}}));
  on('[data-gojournal]', () => go({screen:'journal', jdemo:false, back:{screen:state.screen, pf:state.pf}}));
  on('[data-jump]', b => { const el = document.getElementById(b.dataset.jump); if (el) el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); });
  on('[data-gocmp]', b => go({screen:'compare', cmpA:b.dataset.gocmp, cmpB:null, back:{screen:'home'}}));
  const bt = document.getElementById('bntrack');
  if (bt){
    const dots = [...app.querySelectorAll('[data-bn]')];
    dots.forEach(d => d.addEventListener('click', () => bt.scrollTo({left:+d.dataset.bn * bt.clientWidth, behavior:'smooth'})));
    bt.addEventListener('scroll', () => { const i = Math.round(bt.scrollLeft / bt.clientWidth); dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i))); }, {passive:true});
  }
  on('[data-goquiz]', () => go({screen:'quiz', qi:0, qa:null, quizNext:null, back:{screen:state.screen, pf:state.pf}}));
  on('[data-jdemo]', () => { state.jdemo = true; rerender(true); });
  on('[data-jans]', b => { const j = journal(); j[+b.dataset.jans].ans = b.dataset.v; saveJournal(); rerender(true); toast(b.dataset.v === 'ยังจริงอยู่' ? 'บันทึกแล้ว ถือต่อด้วยเหตุผลเดิม' : 'บันทึกแล้ว ลองเปิดการ์ดดูว่ามีอะไรเปลี่ยน'); });
  on('[data-qa]', b => { state.qa = +b.dataset.qa; rerender(true); });
  on('[data-qnext]', () => { state.qi = (state.qi || 0) + 1; state.qa = null; if (state.qi >= QUIZ.length) LS.set('trinity.quiz.v1', true); rerender(); });
  on('[data-quizgo]', () => { const n = state.quizNext; state.quizNext = null; if (n && n.buyStock) openBuy(n.id, n.from, n.reel, 'l'); else if (n) go(n); else goBack(); });
  const sel = document.getElementById('cmpsel'); if (sel) sel.addEventListener('change', () => { state.cmpB = sel.value; rerender(true); });
  if (state.screen === 'fundbuy') bindFundBuy(app);
  if (state.screen === 'goldbuy') bindGoldBuy(app);
}
/* every first simulated buy goes through the 3-question quiz first */
function startBuy(next){
  if (!quizPassed()){ go({screen:'quiz', qi:0, qa:null, quizNext:next, back:next.back}); return; }
  go(next);
}
