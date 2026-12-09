/* ================= portfolio, transactions, follow, compare, share, quiz, journal, open account =================
   Everything here is a simulation kept in this browser (localStorage). No money or order leaves the device. */
const LS = {
  get(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const PORT_KEYS = ['trinity.port.v1', 'trinity.watchs.v1', 'trinity.quiz.v1', 'trinity.journal.v1', 'trinity.recent.v1', 'trinity.path.v1'];
const BACK_SVG = '<svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GOLD_G = 15.244;          // grams in 1 baht-weight of 96.5% gold bar
const DEMO_MIN = 100;           // demo minimum for funds and gold when the source gives none
/* 1-year lows are populated dynamically in local SETSMART mode only (null in public demo mock mode) */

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
/* ---------- home: beginner path (quiz -> 3 mock buys -> real account) and recently opened cards ---------- */
const recentIds = () => (LS.get('trinity.recent.v1', []) || []).filter(id => IPOS[id]).slice(0, 3);
function noteRecent(id){ if (!IPOS[id]) return; const r = recentIds().filter(x => x !== id); r.unshift(id); LS.set('trinity.recent.v1', r.slice(0, 3)); }
function pathCardHTML(){
  if (LS.get('trinity.path.v1', '') === 'done') return '';
  const q = quizPassed(), n = Math.min(3, buyCount()), ok = q && n >= 3;
  const steps = [[t('path.quiz'), q ? t('path.passed') : t('path.quizSub'), q], [t('path.buy'), t('path.buyN', {n}), n >= 3], [t('path.open'), ok ? t('path.unlocked') : t('path.locked'), false]];
  const cur = !q ? 0 : n < 3 ? 1 : 2, done = steps.filter(s => s[2]).length;
  const cta = cur === 0 ? '<button class="btn" type="button" data-goquiz>' + t('path.ctaQuiz') + '</button>'
    : cur === 1 ? '<button class="btn" type="button" data-jump="stocklist">' + t('path.ctaPick') + '</button>'
    : '<button class="btn" type="button" data-goopen data-pathdone>' + t('path.ctaOpen') + '</button>';
  return `<section class="pathcard" aria-labelledby="path-h">
    <div class="path-top"><h2 id="path-h">${t('path.title')}</h2><span class="num">${done} / 3</span><button type="button" class="path-x" data-pathhide aria-label="${t('path.hide')}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
    <ol class="path-steps">${steps.map(([lbl, s, d], i) => `<li class="${d ? 'ps-ok' : i === cur ? 'ps-cur' : ''}"${i === cur ? ' aria-current="step"' : ''}><i aria-hidden="true">${d ? '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3l2.3 2.3L9.5 3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i + 1}</i><b>${lbl}</b><span>${s}</span></li>`).join('')}</ol>
    ${cta}</section>`;
}
function recentHTML(){
  const r = recentIds(); if (!r.length) return '';
  return `<section class="recent" aria-labelledby="recent-h"><h2 id="recent-h">${t('home.recent')}</h2><div class="recent-row">${r.map(id => { const s = IPOS[id], q = LIVE.th[s.ticker] || {}; return `<button type="button" data-open="${id}"><b>${s.ticker}</b><span>${esc(s.brand.split(' · ')[0])}</span>${q.l ? `<em class="num">${nf(q.l)} <small class="${q.p < 0 ? 'dn' : q.p > 0 ? 'up' : ''}">${q.p > 0 ? '+' : ''}${nf(q.p)}%</small></em>` : ''}</button>`; }).join('')}</div></section>`;
}
const pxOf = id => (LIVE.th[IPOS[id].ticker] || {}).l || IPOS[id].simPrice;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

/* one place that moves money and units: wallet out, holding in, history row, optional reason */
function recordBuy({t, id, name, q, amt, cost, why, unitLabel}){
  const w = walletState(), p = port(), d = todayISO();
  w.bal = Math.round((w.bal - amt) * 100) / 100;
  w.tx.unshift({d, k:'out', a:amt, t, id, q, m:`ซื้อ${t === 'stock' ? 'หุ้น' : t === 'fund' ? 'กองทุน' : 'ทอง'} ${name}${q ? ' ' + q + ' ' + unitLabel : ''} (จำลอง)`});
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
function goBack(){ const b = state.back; navBack(b ? {...b, back:null} : {screen:'home'}); }
const WHY_OPTS = {stock:['ชอบแบรนด์ ใช้เองทุกวัน', 'อยากได้ปันผล', 'อยากลองซื้อจริงดูก่อน', 'ถือยาวเก็บเงิน'], fund:['ไม่อยากเลือกหุ้นเอง', 'อยากกระจายความเสี่ยง', 'ถือยาวเก็บเงิน'], gold:['เก็บไว้กันเงินเฟ้อ', 'อยากกระจายความเสี่ยง', 'อยากลองซื้อดูก่อน']};
const whyBox = (subject, kind = 'stock') => `<div class="card whybox"><label for="why"><b>ทำไมถึงซื้อ${esc(subject)}</b></label>
  <p class="small muted" style="margin:2px 0 8px">ไม่บังคับ · อีก 30 วันน้องฮูกจะพากลับมาดูว่าเหตุผลนี้ยังจริงไหม</p>
  <div class="quick whyq">${WHY_OPTS[kind].map(x => `<button type="button" data-why="${x}">${x}</button>`).join('')}</div>
  <textarea id="why" rows="2" maxlength="200" placeholder="เช่น ยอดขายยังโต แม้กำไรลด"></textarea></div>`;
function bindWhy(app){ app.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => { const t = document.getElementById('why'); t.value = b.dataset.why; t.focus(); })); }
const emptyCard = (title, body, btn, attr) => `<div class="card bempty"><img src="${OWL}" alt="" width="56" height="56"><b>${title}</b><p>${body}</p>${btn ? `<button class="btn" type="button" ${attr}>${btn}</button>` : ''}</div>`;

/* ---------- portfolio: overview + one page per type ---------- */
const PT = [['all', 'ภาพรวม'], ['cash', 'เงินสด'], ['stock', 'หุ้น'], ['fund', 'กองทุน'], ['gold', 'ทอง']];
function portTotals(){
  const p = port(), g = LIVE.gold;
  const st = Object.entries(p.stocks).reduce((a, [id, h]) => ({v:a.v + h.q * pxOf(id), c:a.c + h.cost, n:a.n + 1}), {v:0, c:0, n:0});
  const fd = Object.values(p.funds).reduce((a, h) => ({v:a.v + h.amt, c:a.c + h.amt, n:a.n + 1}), {v:0, c:0, n:0});
  const gd = {v:p.gold.w * g.barBuy, c:p.gold.cost, n:p.gold.w > 0 ? 1 : 0};
  return {st, fd, gd, inv:st.v + fd.v + gd.v, cash:walletState().bal};
}
const plHTML = (v, c) => { const d = v - c, pc = c ? d / c * 100 : 0; const k = d > 0.004 ? 'up' : d < -0.004 ? 'down' : 'flat'; return `<span class="chg ${k}">${TRI[k]}<span class="num">${d >= 0 ? '+' : '−'}${nf(Math.abs(d))} (${nf(Math.abs(pc))}%)</span></span>`; };
function txRowHTML(t){
  const ic = t.k === 'in' ? '+' : t.k === 'wd' ? '↑' : {stock:'หุ้น', fund:'กอง', gold:'ทอง'}[t.t] || '−';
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
    const parts = [['cash', 'เงินสด', T.cash], ['stock', 'หุ้น', T.st.v], ['fund', 'กองทุน', T.fd.v], ['gold', 'ทอง', T.gd.v]];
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
      ${typeof tmEntry === 'function' ? tmEntry() : ''}
      ${due ? `<button type="button" class="duecard" data-gojournal><b>มี ${due} เหตุผลที่ถึงเวลาทบทวน</b><small>ซื้อไปครบ 30 วันแล้ว ลองเช็กว่าเหตุผลยังจริงอยู่ไหม</small>${CHEV}</button>` : ''}
      <h2 class="ash2">แยกตามประเภท</h2>
      <div class="ptlist">${row('cash', 'เงินสด', {v:T.cash, c:T.cash, n:1}, 'เงินจำลองในบัญชี')}${row('stock', 'หุ้น', T.st, T.st.n ? T.st.n + ' ตัว' : 'ซื้อจากการ์ดหุ้น')}${row('fund', 'กองทุน', T.fd, T.fd.n ? T.fd.n + ' กอง' : 'ซื้อจากหน้ากองทุน')}${row('gold', 'ทอง', T.gd, T.gd.n ? nf(p.gold.w, 4) + ' บาททองคำ' : 'ซื้อจากหน้าตลาด > ทอง')}</div>
      <div class="ash2 row2"><h2>รายการล่าสุด</h2><button class="textbtn" type="button" data-gotx>ดูทั้งหมด ${w.tx.length}</button></div>
      <div class="slist">${recent.map(txRowHTML).join('')}</div>
      <div class="ash2 row2"><h2>อื่นๆ</h2></div>
      <div class="group">
        ${mrow('note', 'เหตุผลที่ซื้อ', journal().length + ' รายการ · กลับมาทบทวนทุก 30 วัน', '', 'data-gojournal')}
        ${mrow('quiz', 'เปิดบัญชีหุ้นจริง', `ซื้อจำลอง ${Math.min(3, buyCount())}/3 · ด่านมือใหม่ ${quizPassed() ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน'}`, '', 'data-goopen')}
      </div>
      <p class="disclaimer" style="padding:0 20px">${typeof isMockData === "function" && !isMockData() ? `มูลค่าหุ้นคิดจากข้อมูล SETSMART ณ ${LIVE.asof} (ใช้ภายในทีม) ทองคิดจากราคาจำลอง` : "มูลค่าหุ้นและทองคำคิดจากราคาจำลองสำหรับเดโม ไม่ใช่ราคาตลาดจริง"} กองทุนแสดงตามเงินที่ลงไปเพราะเดโมยังไม่มีราคา NAV รายวัน ทุกอย่างเป็นการจำลอง</p>`;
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
      <p class="disclaimer" style="padding:0 20px">${typeof srcLine === "function" ? srcLine() : "ราคาจำลองสำหรับเดโม"} · ทุนรวมค่าธรรมเนียมจำลองแล้ว</p>`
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
const TXF = [['all', 'ทั้งหมด'], ['buy', 'ซื้อ'], ['in', 'เติมเงิน'], ['wd', 'ถอนเงิน']];
function txScreen(){
  const w = walletState(), f = state.txf || 'all';
  const rows = w.tx.filter(t => f === 'all' || (f === 'buy' ? t.k === 'out' : f === 'wd' ? t.k === 'wd' : t.k === 'in'));
  const ic = t => t.k === 'in' ? '+' : t.k === 'wd' ? '↑' : {stock:'หุ้น', fund:'กอง', gold:'ทอง'}[t.t] || '−';
  let last = '', html = '';
  rows.forEach((t, i) => {
    if (t.d !== last){ html += `${i ? '</div>' : ''}<h3 class="txday">${fmtD(t.d)}</h3><div class="slist">`; last = t.d; }
    const open = t.t === 'stock' && IPOS[t.id] ? `data-open="${t.id}"` : t.t === 'fund' && FUNDS[t.id] ? `data-fund="${t.id}"` : '';
    html += `<${open ? 'button type="button"' : 'div'} class="srow txrow ${open ? '' : 'static'}" ${open}><span class="txi ${t.k === 'in' ? 'in' : 'out'}" aria-hidden="true">${ic(t)}</span><span class="sr-id"><b>${esc(t.m)}</b><span class="sub"><em>${t.k === 'in' ? 'เงินเข้า' : 'เงินออก'}</em></span></span><span class="sr-px"><b class="num ${t.k === 'in' ? 'up' : ''}">${t.k === 'in' ? '+' : '−'}${nf(t.a)}</b> <small>THB</small></span></${open ? 'button' : 'div'}>`;
  });
  if (rows.length) html += '</div>';
  const inSum = w.tx.filter(t => t.k === 'in').reduce((s, t) => s + t.a, 0), outSum = w.tx.filter(t => t.k === 'out' || t.k === 'wd').reduce((s, t) => s + t.a, 0);
  return pageTop('ธุรกรรม', 'จำลอง') + `
    <div class="txsum"><div><span>เงินเข้า</span><b class="num up">+${nf(inSum)}</b></div><div><span>เงินออก</span><b class="num">${outSum ? '−' : ''}${nf(outSum)}</b></div><div><span>คงเหลือ</span><b class="num">${nf(w.bal)}</b></div></div>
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
    <div class="buyhead"><div class="m">ทองคำแท่ง 96.5% · ${g.sim ? "ข้อมูลจำลองสำหรับเดโม" : "สมาคมค้าทองคำ " + g.t}</div><h2>ออมทอง</h2><div class="price"><b class="num">${nf(g.barSell, 0)}</b><span>บาท ต่อ 1 บาททองคำ (ราคาขายออก)</span></div></div>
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
  {q:'บริษัทใหญ่ที่คนรู้จักทั้งประเทศ ซื้อหุ้นแล้วขาดทุนได้ไหม', a:['ได้ ราคาหุ้นทุกตัวขึ้นลงได้', 'ไม่ได้ บริษัทใหญ่ไม่มีทางขาดทุน'], ok:0, ex:'ถูกต้อง บริษัทใหญ่ก็ขาดทุนได้ เช่น หุ้น CBG (คาราบาวแดง) เคยลงจาก 82 บาทเหลือ 46.50 บาทในปีเดียว ซื้อ 1,000 บาทจะเหลือราว 570 บาท'},
  {q:'มีเงินไม่มาก อยากซื้อหุ้นแค่ 10 หุ้น ทำได้ไหม', a:['ได้ ซื้อตั้งแต่ 1 หุ้นก็ได้', 'ไม่ได้ ต้องซื้อทีละ 100 หุ้นเท่านั้น'], ok:0, ex:'ใช่ ซื้อน้อยกว่า 100 หุ้นได้ เรียกว่า "หุ้นเศษ" แค่ราคาอาจต่างจากปกติเล็กน้อย ในแอปนี้กดเลือกเป็นจำนวนเงินบาทได้เลย'},
  {q:'บริษัทกำไรเพิ่มเยอะ เพราะขายที่ดินไปครั้งเดียว ควรคิดยังไง', a:['ธุรกิจหลักโตขึ้นเยอะแน่ ๆ', 'เงินก้อนนี้อาจไม่มีอีก ดูกำไรจากธุรกิจหลักด้วย'], ok:1, ex:'ใช่ ขายที่ดินได้เงินครั้งเดียว ปีหน้าอาจไม่มี ดูที่ "กำไรปกติ" ในการ์ดหุ้นแทน เช่น OSP กำไรรวมโต 124% แต่กำไรจากธุรกิจหลักโต 15%'}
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
    ${typeof parentCard === 'function' ? parentCard() : ''}
    <h3 class="fh">เปิดบัญชีหุ้นจริงต้องมีอะไร</h3>
    <ol class="steps2"><li><b>บัตรประชาชน</b><span>อายุ 20 ปีขึ้นไป ถ้าต่ำกว่านั้นต้องให้ผู้ปกครองยินยอม</span></li><li><b>บัญชีธนาคารชื่อตัวเอง</b><span>ไว้ตัดเงินตอนซื้อ และรับเงินตอนขายหรือได้ปันผล</span></li><li><b>แบบประเมินความเสี่ยง (Suitability Test)</b><span>ตามที่ ก.ล.ต. กำหนด ช่วยบอกว่าการลงทุนแบบไหนเหมาะกับเรา</span></li></ol>
    <p class="small muted" style="margin:0 20px">ขั้นตอนจริงเป็นไปตามที่ <span class="nw">บล.ทรีนีตี้</span> กำหนด · พอร์ตจำลองในแอปไม่ย้ายไปบัญชีจริง</p>
    <div class="card warnbox"><b>ยังไม่ต้องรีบ</b> ฝึกในแอปต่อได้ไม่จำกัด เงินจริงควรเป็นเงินที่ไม่ต้องใช้ในเร็วๆ นี้</div>
    ${icCard()}
    <div class="openbtns">${ok ? `<a class="btn" href="https://www.trinitythai.com/" target="_blank" rel="noopener">ไปเว็บ <span class="nw">บล.ทรีนีตี้</span></a>` : `<button class="btn" type="button" disabled>ปลดล็อกเมื่อฝึกครบ</button>`}<button class="ghostbtn" type="button" data-goto="home">ฝึกในแอปต่อ</button></div></div>`;
}

/* ---------- hand-off to a licensed investment consultant (IC) at Trinity ----------
   The app teaches; personal buy/sell advice must come from a licensed IC. In the demo this only
   opens Trinity's official website in a new tab: no call, no form, nothing sent from the app. */
const IC_URL = 'https://www.trinitythai.com/';
const EXT_SVG = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5.5 3H3v8h8V8.5M8 3h3v3M11 3L6.5 7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function icCard(){
  return `<div class="card iccard"><b>อยากได้คำแนะนำที่ดูจากเป้าหมายของคุณเอง</b>
    <p>น้องฮูกสอนวิธีอ่านหุ้นได้ แต่บอกไม่ได้ว่าควรซื้อหรือขาย คำแนะนำแบบนั้นต้องมาจากผู้แนะนำการลงทุน (IC) ที่มีใบอนุญาตจาก ก.ล.ต.</p>
    <a class="ghostbtn" href="${IC_URL}" target="_blank" rel="noopener">ไปเว็บ <span class="nw">บล.ทรีนีตี้</span> ${EXT_SVG}</a>
    <small>ไปที่เว็บไซต์ <span class="nw">บล.ทรีนีตี้</span> เพื่อนัดคุยกับผู้แนะนำการลงทุนที่มีใบอนุญาต ในเว็บเลือก "เปิดบัญชี" แบบผ่านเจ้าหน้าที่การตลาด</small></div>`;
}
function icLine(){
  return `<a class="icline" href="${IC_URL}" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="7.5" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 18.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>อยากได้คำแนะนำเฉพาะตัว <b>คุยกับผู้เชี่ยวชาญ (IC)</b></span>${EXT_SVG}</a>`;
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
    profit: `${f.est && f.est.includes(n - 1) ? '≈' : ''}${fmt(last)} ล้านบาท<br><small>${f.title || 'กำไรสุทธิ'} ${f.labels[n - 1]}</small>`,
    growth: g === null ? '<span class="st st-na">ไม่มีปีก่อนให้เทียบ</span>' : `<span class="st st-${g < 0 ? 'crit' : 'good'}">${g > 0 ? '+' : ''}${nf(g, 1)}%</span>`,
    found: (n => n ? `<b>${n}</b> เรื่องต้องระวัง<br><small class="muted">จาก 6 เรื่องที่ตรวจ</small>` : 'ยังไม่เจอ<br><small class="muted">จาก 6 เรื่องที่ตรวจ</small>')(foundCount(s)),
    swing: st('swing'), debt: st('debt'), oneoff: st('oneoff'), ix,
    holder: h ? `${esc(h.list[0][0])} <small>${nf(h.list[0][1])}%</small>` : '<span class="st st-na">ไม่มีข้อมูล</span>'
  };
}
function compareScreen(){
  const a = IPOS[state.cmpA] || IPOS.cbg, ids = Object.keys(IPOS).filter(id => id !== a.id), b = IPOS[state.cmpB] && state.cmpB !== a.id ? IPOS[state.cmpB] : IPOS[a.id === 'osp' ? 'cbg' : (a.cat === 'food' ? 'osp' : ids[0])];
  const A = cmpCol(a), B = cmpCol(b);
  const rows = [['price', 'ราคาล่าสุด'], ['pe', 'P/E (ราคาเทียบกำไร)'], ['dy', 'ปันผลตอบแทนต่อปี'], ['profit', 'กำไรปีล่าสุด'], ['growth', 'กำไรโตจากปีก่อน'], ['found', 'เรื่องต้องระวัง'], ['swing', 'ราคาเหวี่ยงแรง'], ['oneoff', 'กำไรมีรายการพิเศษ'], ['debt', 'หนี้สูง'], ['ix', 'อยู่ในดัชนี'], ['holder', 'ผู้ถือหุ้นอันดับ 1']];
  return pageTop('เทียบหุ้น') + `
    <div class="cmphead"><button type="button" class="cmpa" data-open="${a.id}"><b>${a.ticker}</b><small>${esc(a.brand.split(' · ')[0])}</small></button>
      <label class="cmpb"><span class="sr">เลือกหุ้นที่จะเทียบ</span><select id="cmpsel">${ids.map(id => `<option value="${id}" ${id === b.id ? 'selected' : ''}>${IPOS[id].ticker} · ${esc(IPOS[id].brand.split(' · ')[0])}</option>`).join('')}</select></label></div>
    <div class="cmptable">${rows.map(([k, l]) => `<div class="cmprow"><span class="cl">${l}</span><span>${A[k]}</span><span>${B[k]}</span></div>`).join('')}</div>
    <div class="card owlnote"><img src="${OWL}" alt="" width="36" height="36"><p>น้องฮูกไม่บอกว่าตัวไหนดีกว่า ตัวเลขชุดเดียวกันอาจเหมาะกับคนหนึ่งแต่ไม่เหมาะกับอีกคน ลองถามตัวเองว่าอยากได้อะไรจากหุ้นตัวนี้ เช่น ปันผล หรือการเติบโต</p></div>
    <p class="disclaimer">${typeof isMockData === "function" && !isMockData() ? `ราคา P/E และปันผลตอบแทนหุ้นไทยจาก SETSMART ณ ${LIVE.asof} ใช้ภายในทีม` : "ราคา P/E และปันผลตอบแทนเป็นข้อมูลจำลองสำหรับเดโม (P/E จำลองไม่ผูกกับกำไรจริง)"} กำไรจากงบที่การ์ดแต่ละใบอ้างอิง ปีที่มีเครื่องหมาย ≈ คือตัวเลขประมาณ ไม่ใช่คำแนะนำการลงทุน</p>`;
}

/* ---------- share a card as an image ---------- */
function shareScreen(ipo){
  return pageTop('แชร์การ์ด') + `<div class="sharew">
    <div class="storyprev sp-img"><img id="storyimg" alt="ตัวอย่างรูปการ์ด ${ipo.ticker} สำหรับ Story: บริษัททำอะไร ตัวเลขหลัก กำไรย้อนหลัง เรื่องที่ต้องระวัง จุดแข็ง และผู้ถือหุ้นใหญ่" width="252" height="448"><span class="sp-load">กำลังสร้างรูป…</span></div>
    <p class="small muted" style="text-align:center;margin:12px 20px 0">รูปขนาด Story 9:16 ไม่มีข้อมูลพอร์ตหรือยอดเงินของคุณ</p>
    <div class="openbtns"><button class="ghostbtn" type="button" data-savepng>บันทึกรูป</button><button class="btn" type="button" data-sharepng>แชร์ไป Story</button></div></div>`;
}
/* show the real PNG as the preview, so what you see is exactly what gets saved */
let STORY_URL = null;
async function showStoryPreview(ipo){
  const blob = await storyPNG(ipo), im = document.getElementById('storyimg'); if (!blob || !im) return;
  if (STORY_URL) URL.revokeObjectURL(STORY_URL); STORY_URL = URL.createObjectURL(blob);
  im.src = STORY_URL; im.closest('.storyprev').classList.add('ready');
}
function wrapLines(ctx, text, maxW){
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('th', {granularity:'word'}).segment(text)].map(s => s.segment) : text.split('');
  const lines = []; let cur = '';
  seg.forEach(w => { if (ctx.measureText(cur + w).width > maxW && cur){ lines.push(cur.trim()); cur = w; } else cur += w; });
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
/* wrap, keep at most n lines, and end with … when text was cut */
function clampLines(ctx, text, maxW, n){
  const ls = wrapLines(ctx, text, maxW); if (ls.length <= n) return ls;
  const out = ls.slice(0, n); let last = out[n - 1];
  while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
  out[n - 1] = last + '…'; return out;
}
async function storyPNG(ipo){
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const font = (w, s, f) => `${w} ${s}px ${f === 'd' ? "'Bai Jamjuree'" : "'IBM Plex Sans Thai'"}, sans-serif`;
  try { await document.fonts.ready; } catch(e){}
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const INK = '#111', MUTE = '#6E6E6A', TRACK = '#F3F3F1', GOOD = '#1A7343', CRIT = '#B3261E', WARN = '#8A5200';
  const L = 120, R = W - 120, CW = R - L;
  const text = (t, px, py, w, s, col, f) => { x.font = font(w, s, f); x.fillStyle = col; x.fillText(t, px, py); };
  const label = (t, py) => text(t, L, py, 600, 30, MUTE);
  x.fillStyle = TRACK; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(60, 90, W - 120, H - 180, 48); x.fill();

  /* header */
  const m = await img(MARK), o = await img(OWL); if (m) x.drawImage(m, L, 150, 60, 60);
  text('Trinity 2.0', L + 76, 194, 700, 40, INK, 'd');
  x.font = font(600, 28); const chip = 'การ์ดหุ้นมือใหม่', cw = x.measureText(chip).width + 44;
  x.fillStyle = TRACK; x.beginPath(); x.roundRect(R - cw, 152, cw, 56, 28); x.fill(); text(chip, R - cw + 22, 190, 600, 28, INK);

  /* who */
  let y = 316; text(ipo.ticker, L, y, 700, 104, INK, 'd');
  y += 60; x.font = font(500, 34); text(clampLines(x, `${ipo.brand.split(' · ')[0]} · ${ipo.sector || ipo.market || ''} · ${ipo.when}`.replace(/ · ·/g, ' ·'), CW, 1)[0], L, y, 500, 34, MUTE);

  /* what it does */
  y += 76; label('บริษัทนี้ทำอะไร', y); y += 54; x.font = font(500, 38);
  clampLines(x, ipo.what || ipo.summary, CW, 3).forEach(l => { text(l, L, y, 500, 38, INK); y += 52; });

  /* key numbers 2×2 */
  const q = LIVE.th[ipo.ticker] || {}, f = ipo.fin, n = f.profit.length, last = f.profit[n - 1], prev = n > 1 ? f.profit[n - 2] : null, g = prev ? (last / prev - 1) * 100 : null;
  const mock = typeof isStockMock === 'function' ? isStockMock(ipo.ticker) : !!q.sim;
  const tiles = [
    [mock ? 'ราคาจำลอง (เดโม)' : `ราคา ณ ${LIVE.asof.split(' ').slice(0, 3).join(' ')}`, q.l ? `${nf(q.l)} บาท` : 'ไม่มีข้อมูล', null],
    [mock ? 'P/E จำลอง (ไม่ผูกกำไรจริง)' : 'P/E ราคาเทียบกำไร', q.pe ? `${nf(q.pe)} เท่า` : 'ไม่มีข้อมูล', null],
    [mock ? 'ปันผลจำลอง (เดโม)' : 'ปันผลตอบแทนต่อปี', q.dy ? `${nf(q.dy)}%` : 'ไม่มีข้อมูล', null],
    [`${f.title || 'กำไรสุทธิ'} ${f.labels[n - 1]}`, `${f.est && f.est.includes(n - 1) ? '≈' : ''}${fmt(last)} ล้านบาท`, g === null ? null : [`${g > 0 ? '+' : ''}${nf(g, 1)}% จากปีก่อน`, g < 0 ? CRIT : GOOD]]
  ];
  y += 14; const tw = (CW - 20) / 2, th = 140;
  tiles.forEach(([k, v, sub], i) => {
    const tx = L + (i % 2) * (tw + 20), ty = y + Math.floor(i / 2) * (th + 20);
    x.fillStyle = TRACK; x.beginPath(); x.roundRect(tx, ty, tw, th, 28); x.fill();
    x.font = font(500, 27); text(clampLines(x, k, tw - 56, 1)[0], tx + 28, ty + 46, 500, 27, MUTE);
    text(v, tx + 28, ty + 96, 700, v === 'ไม่มีข้อมูล' ? 36 : 48, v === 'ไม่มีข้อมูล' ? MUTE : INK, 'd');
    if (sub) text(sub[0], tx + 28, ty + 126, 600, 26, sub[1]);
  });
  y += th * 2 + 20;

  /* profit by year (only when there is more than one year to compare) */
  if (n > 1){
    y += 60; label(`${f.title || 'กำไรสุทธิ'}ย้อนหลัง (ล้านบาท)`, y); y += 62;
    const bh = 80, max = Math.max(...f.profit.map(v => Math.abs(v))) || 1, bw = Math.min(150, (CW - (n - 1) * 30) / n);
    f.profit.forEach((v, i) => {
      const h = Math.max(8, Math.abs(v) / max * bh), bx = L + i * (bw + 30), est = f.est && f.est.includes(i);
      x.fillStyle = v < 0 ? CRIT : i === n - 1 ? INK : '#C9C9C4'; x.beginPath(); x.roundRect(bx, y + bh - h, bw, h, 12); x.fill();
      x.font = font(600, 26); x.fillStyle = MUTE; x.textAlign = 'center';
      x.fillText(`${est ? '≈' : ''}${f.labels[i]}`, bx + bw / 2, y + bh + 36);
      x.fillStyle = INK; x.fillText(fmt(v), bx + bw / 2, y + bh - h - 12); x.textAlign = 'left';
    });
    y += bh + 40;
  }

  /* what to watch out for, then strengths */
  const nf6 = foundCount(ipo), hd = typeof HOLDERS !== 'undefined' && HOLDERS[ipo.id], BOTTOM = H - 344 - (hd ? 142 : 0);
  y += 62; label(nf6 ? `เรื่องที่ต้องระวัง (เจอ ${nf6} จาก 6 เรื่องที่ตรวจ)` : `เรื่องที่ต้องระวัง (ตรวจ 6 เรื่อง ยังไม่เจอใน${ipo.when})`, y); y += 18;
  const risk = ipo.signals.length ? [] : [['!', 'ราคาหุ้นขึ้นลงได้ ลงทุนแล้วขาดทุนได้', WARN]];
  const items = [...ipo.signals.slice(0, 2).map(s => ['!', s.title, s.level === 'crit' ? CRIT : WARN]), ...risk, ...ipo.strengths.slice(0, 4 - Math.min(2, Math.max(1, ipo.signals.length))).map(t => ['+', t, GOOD])];
  let shownStrong = false;
  for (const [k, t, col] of items){
    x.font = font(500, 34); const ls = clampLines(x, t, CW - 70, 2), need = ls.length * 46 + (k === '+' && !shownStrong ? 62 : 0);
    if (y + need > BOTTOM) continue;
    if (k === '+' && !shownStrong){ y += 62; label('จุดแข็ง', y - 18); shownStrong = true; }
    y += 46; x.fillStyle = col; x.beginPath(); x.arc(L + 20, y - 12, 20, 0, Math.PI * 2); x.fill();
    text(k, L + 20 - (k === '!' ? 5 : 9), y - 2, 700, 30, '#FFFFFF');
    ls.forEach((l, i) => text(l, L + 64, y + i * 46, 500, 34, '#2B2B28')); y += (ls.length - 1) * 46 + 26;
  }

  /* top shareholder */
  if (hd){
    y += 66; label(`ผู้ถือหุ้นใหญ่อันดับ 1 (ข้อมูล ${hd.asof})`, y); y += 50; x.font = font(600, 34);
    text(clampLines(x, `${hd.list[0][0]} ${nf(hd.list[0][1])}%`, CW, 1)[0], L, y, 600, 34, INK);
  }

  /* footer */
  x.fillStyle = '#EEEEEA'; x.fillRect(L, H - 300, CW, 2);
  if (o) x.drawImage(o, L, H - 270, 96, 96);
  x.font = font(600, 28); clampLines(x, 'ข้อมูลเพื่อการเรียนรู้ ไม่ใช่คำแนะนำให้ซื้อหรือขาย ตรวจข้อมูลล่าสุดที่ set.or.th', CW - 120, 2).forEach((l, i) => text(l, L + 120, H - 234 + i * 38, 600, 28, INK));
  x.font = font(500, 24); clampLines(x, `${mock ? 'ราคา P/E และปันผลเป็นข้อมูลจำลองสำหรับเดโม' : 'ข้อมูลจริง SETSMART ณ ' + LIVE.asof + ' · ใช้ภายในทีม'} ส่วนงบจาก ${f.src.split(' (')[0]}`, CW - 120, 2).forEach((l, i) => text(l, L + 120, H - 148 + i * 34, 500, 24, MUTE));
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
/* ---------- one government bond: what it is, what the yield means, how people actually hold one ---------- */
function bondScreen(){
  const row = LIVE.bonds.find(b => b[0] === state.bond) || LIVE.bonds[0], [code, name, ttm, y, bp] = row;
  const bill = /^T-BILL/.test(code), yrs = parseFloat(ttm), per10k = 10000 * y / 100;
  const total = bill ? 10000 * y / 100 * yrs : per10k * yrs;
  const near = LIVE.curve.reduce((a, c) => { const t = c[0].includes('เดือน') ? parseFloat(c[0]) / 12 : parseFloat(c[0]); return Math.abs(t - yrs) < Math.abs(a.t - yrs) ? {t, l:c[0], v:c[1]} : a; }, {t:99});
  return pageTop(code, bill ? 'ตั๋วเงินคลัง' : 'พันธบัตรรัฐบาล') + `
    <div class="pthero"><span>${esc(name)}</span><b class="num">${nf(y)}<small> % ต่อปี</small></b>
      <p class="small muted" style="margin:4px 0 0">ผลตอบแทนถ้าถือจนครบกำหนด (yield) · เหลืออายุ ${esc(ttm)} ปี · ${bp ? `${bp < 0 ? 'ลดลง' : 'เพิ่มขึ้น'} ${nf(Math.abs(bp))} bps จากเมื่อวาน` : 'เท่าเมื่อวาน'}</p>
      <p class="small muted" style="margin:2px 0 0">${LIVE.bondAsof === "ข้อมูลจำลองสำหรับเดโม" ? "ข้อมูลจำลองสำหรับเดโม (ไม่ใช่ราคา ThaiBMA จริง)" : "ข้อมูล ThaiBMA ณ " + LIVE.bondAsof}</p></div>
    <div class="card about" style="margin:14px 16px 0"><h3 style="margin:0 0 6px">ตัวเลขนี้แปลว่าอะไร</h3>
      <p>ถ้าซื้อที่ yield นี้แล้วถือจนครบกำหนด เงิน 10,000 บาทจะได้ผลตอบแทนราว <b class="num">${nf(per10k)} บาทต่อปี</b>${yrs >= 1 ? ` หรือราว <b class="num">${nf(total, 0)} บาท</b> ตลอด ${esc(ttm)} ปี` : ` (ถือ ${esc(ttm)} ปี ได้ราว <b class="num">${nf(total)} บาท</b>)`} ก่อนหักภาษี Trinity 2.0 คำนวณจาก yield อย่างง่าย ไม่คิดดอกเบี้ยทบต้น</p>
      <p>yield กับราคาพันธบัตรเดินสวนกัน ถ้า yield ลด ราคาพันธบัตรที่มีอยู่จะขึ้น ถ้าต้องขายก่อนครบกำหนด อาจได้มากหรือน้อยกว่าที่จ่ายไป</p>
      ${near.l ? `<p class="small muted" style="margin:0">บนเส้นผลตอบแทน อายุใกล้เคียงคือ ${near.l} ที่ ${nf(near.v)}% ถือนานขึ้นมักได้ yield สูงขึ้น</p>` : ''}</div>
    <div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">${bill ? 'ตั๋วเงินคลังคืออะไร' : 'พันธบัตรรัฐบาลคืออะไร'}</h3>
      <p>${bill ? 'ตราสารหนี้ระยะสั้นไม่เกิน 1 ปีที่กระทรวงการคลังออกเพื่อกู้เงิน ไม่จ่ายดอกเบี้ยระหว่างทาง แต่ขายต่ำกว่าราคาหน้าตั๋ว แล้วจ่ายคืนเต็มเมื่อครบกำหนด' : 'การให้รัฐบาลกู้เงิน รัฐจ่ายดอกเบี้ยตามงวด และคืนเงินต้นเมื่อครบกำหนด ความเสี่ยงผิดนัดชำระต่ำมากเพราะผู้ออกคือรัฐบาล แต่ราคาขึ้นลงได้ระหว่างทางตามอัตราดอกเบี้ยในตลาด'}</p></div>
    <div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">คนทั่วไปถือได้ทางไหน</h3>
      <ul class="list"><li>พันธบัตรออมทรัพย์ที่รัฐออกขายให้ประชาชนเป็นรอบ ๆ ผ่านธนาคารและแอปธนาคาร (ไม่ใช่รุ่นในหน้านี้ ซึ่งซื้อขายในตลาดรอง)</li><li>กองทุนตราสารหนี้หรือ Term Fund ที่ลงทุนในพันธบัตรและตั๋วเงินคลัง</li></ul>
      <p class="small muted" style="margin:8px 0 0">เดโมนี้ยังไม่มีการซื้อพันธบัตรจำลอง</p></div>
    <button class="promo" type="button" data-gofunds="term" style="margin-top:14px"><span class="fundico">${FUND_ICON}</span><span><b>ดู Term Fund ที่เปิดขายอยู่</b><span>ลงทุนในตราสารหนี้ผ่านกองทุน</span></span>${CHEV}</button>
    <p class="disclaimer">ข้อมูลเพื่อการเรียนรู้ ไม่ใช่คำแนะนำให้ซื้อหรือขาย</p>`;
}
/* ---------- quote page for a stock that has no Trinity card yet ---------- */
const SEC_TH = {BANK:'ธนาคาร', COMM:'พาณิชย์', ENERG:'พลังงาน', ICT:'เทคโนโลยีสารสนเทศและการสื่อสาร', HELTH:'การแพทย์', FOOD:'อาหารและเครื่องดื่ม', TOURISM:'ท่องเที่ยวและสันทนาการ', MEDIA:'สื่อและสิ่งพิมพ์'};
function quoteScreen(){
  const sym = state.quote, us = state.qm === 'US', q = us ? LIVE.us[sym] : thQuote(sym);
  if (!q) return pageTop('ไม่พบหุ้นนี้') + emptyCard('ยังไม่มีข้อมูลหุ้นนี้', 'ลองกลับไปเลือกหุ้นตัวอื่นในหน้าตลาด');
  const own = !us && Object.values(IPOS).find(x => x.ticker === sym);
  const name = us ? q.n : (LIVE.names[sym] || (own ? own.name : sym));
  const last = us ? q.p : q.l, pc = us ? q.pc : q.p, chg = us ? q.c : q.c, cur = us ? 'ดอลลาร์' : 'บาท';
  const link = us ? null : ['https://www.set.or.th/th/market/product/stock/quote/' + encodeURIComponent(sym) + '/price', 'ดูข้อมูลจริงที่ SET'];
  const kv = us ? [['ราคาปิดก่อนหน้า', nf(q.prev), cur]] : [['P/E', q.pe ? nf(q.pe) : '–', q.pe ? 'เท่า' : ''], ['ปันผลตอบแทน', q.dy ? nf(q.dy) : '–', q.dy ? '% ต่อปี' : ''], ['มูลค่าซื้อขาย', q.v ? nf(q.v, 0) : '–', q.v ? 'ล้านบาท' : '']];
  return pageTop(sym, us ? 'หุ้นสหรัฐฯ' : 'หุ้นไทย') + `
    <div class="pthero"><span>${esc(name)}${!us && q.sec ? ` · หมวด${SEC_TH[q.sec] || q.sec}` : ''}</span><b class="num">${nf(last)}<small> ${cur}</small></b>
      <p class="small" style="margin:4px 0 0">${chgHTML(pc)} <span class="muted">${q.short ? '≈' : ''}${chg > 0 ? '+' : ''}${nf(chg)} ${cur} จากวันก่อน</span></p>
      <p class="small muted" style="margin:2px 0 0">${us ? 'ราคาจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง' : (typeof priceNote === 'function' ? priceNote(sym) : 'ราคาจำลองสำหรับเดโม · ไม่ใช่ราคาตลาดจริง')}</p></div>
    <div class="kv" style="margin:14px 16px 0;grid-template-columns:repeat(${kv.length},minmax(0,1fr))">${kv.map(([l, v, u]) => `<div><span>${l}</span><b class="num">${v} <small>${u}</small></b></div>`).join('')}</div>
    ${us ? '' : `<div class="card about" style="margin:12px 16px 0"><h3 style="margin:0 0 6px">ตัวเลขพวกนี้แปลว่าอะไร</h3><ul class="list">
      <li><b>P/E</b> ราคาหุ้นเป็นกี่เท่าของกำไรต่อหุ้น${q.pe ? ` ตัวนี้ ${nf(q.pe)} เท่า คือถ้ากำไรเท่าเดิม ต้องใช้ราว ${nf(q.pe, 0)} ปีถึงจะได้กำไรเท่าราคาที่จ่าย` : ''} ใช้เทียบกับหุ้นในหมวดเดียวกัน</li>
      <li><b>ปันผลตอบแทน</b> เงินปันผลย้อนหลัง 1 ปีเทียบกับราคาตอนนี้ ปีหน้าอาจได้มากหรือน้อยกว่านี้</li>
      <li><b>มูลค่าซื้อขาย</b> เงินที่ซื้อขายหุ้นตัวนี้ทั้งวัน ยิ่งมากยิ่งซื้อขายง่าย</li></ul></div>`}
    <div class="card about" style="margin:12px 16px 0"><p style="margin:0">หุ้นตัวนี้ยังไม่มีการ์ด Trinity 2.0 ที่ตรวจ 6 เรื่องจากงบและข่าว หน้านี้จึงมีแค่ราคาและตัวเลขพื้นฐาน${us ? ' และเดโมนี้ยังไม่มีการซื้อหุ้นต่างประเทศจำลอง' : ''}</p>
      ${link ? `<a class="ghostbtn" href="${link[0]}" target="_blank" rel="noopener" style="margin-top:10px;text-decoration:none">${link[1]} ${EXT_SVG}</a>` : ''}</div>
    <p class="disclaimer">ข้อมูลเพื่อการเรียนรู้ ไม่ใช่คำแนะนำให้ซื้อหรือขาย</p>`;
}
const PORT_SCREENS = {quote:quoteScreen, bond:bondScreen, port:portScreen, tx:txScreen, fundbuy:() => fundBuyScreen(FUNDS[state.fund]), goldbuy:goldBuyScreen, quiz:quizScreen, journal:journalScreen, open:openScreen, compare:compareScreen, share:() => shareScreen(IPOS[state.ipo])};
function bindPort(app){
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => fn(b, e)));
  on('[data-goback]', goBack);
  on('[data-quote]', b => go({screen:'quote', quote:b.dataset.quote, qm:b.dataset.qm, back:{screen:state.screen, mt:state.mt, sf:state.sf}}));
  on('[data-pnstep]', b => go({...STEPS[+b.dataset.pnstep].go}));
  on('[data-bond]', b => go({screen:'bond', bond:b.dataset.bond, back:{screen:'market', mt:'bond'}}));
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
  if (state.screen === 'share') showStoryPreview(IPOS[state.ipo]);
  on('[data-buyfund]', b => startBuy({screen:'fundbuy', fund:b.dataset.buyfund, famt:null, fdone:0, back:{screen:'fund', fund:b.dataset.buyfund}}));
  on('[data-buygold]', () => startBuy({screen:'goldbuy', gamt:null, gdone:null, back:{screen:'market', mt:'gold'}}));
  on('[data-more]', (b) => { const t = document.getElementById(b.dataset.more); if (!t) return; const open = t.classList.toggle('open'); b.setAttribute('aria-expanded', open); b.textContent = open ? 'ย่อสรุป' : 'อ่านสรุปเต็ม'; });
  on('[data-pathhide]', () => { LS.set('trinity.path.v1', 'done'); rerender(true); });
  on('[data-pathdone]', () => LS.set('trinity.path.v1', 'done'));
  if (state.screen === 'ipo') noteRecent(state.ipo);
  on('[data-wamt]', b => { state.wamt = +b.dataset.wamt; rerender(true); });
  const wa = document.getElementById('wamt'), wd = document.getElementById('dowd');
  if (wa) wa.addEventListener('input', () => {
    const max = Math.floor(walletState().bal), v = Math.round(Number(wa.value)), ok = v >= 1 && v <= max; state.wamt = v;
    wd.disabled = !ok; wd.textContent = wdLabel(ok ? v : 0);
    const h = document.getElementById('wamthint'); h.textContent = wdMsg(v, max); if (ok) h.removeAttribute('role'); else h.setAttribute('role', 'alert');
    wa.closest('.amtinput').classList.toggle('bad', !ok); if (ok) wa.removeAttribute('aria-invalid'); else wa.setAttribute('aria-invalid', 'true');
    document.getElementById('wafter').textContent = '฿ ' + nf(walletState().bal - (ok ? v : 0));
    app.querySelectorAll('[data-wamt]').forEach(q => q.setAttribute('aria-pressed', String(+q.dataset.wamt === v)));
  });
  if (wa) wa.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); wd.click(); } });
  if (wd) wd.addEventListener('click', () => {
    const w = walletState(), v = Math.round(state.wamt ?? Math.min(1000, Math.floor(w.bal)));
    if (!(v >= 1 && v <= Math.floor(w.bal))) return;
    w.bal = Math.round((w.bal - v) * 100) / 100; w.tx.unshift({d:todayISO(), k:'wd', a:v, m:'ถอนเงินเข้าบัญชีธนาคาร (จำลอง)'}); w.tx = w.tx.slice(0, 50); saveWallet();
    state.wamt = null; go({pf:'wddone'}, {replace:true});
  });
  on('[data-icweb]', () => window.open(IC_URL, '_blank', 'noopener'));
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
  on('[data-quizgo]', () => { const n = state.quizNext; state.quizNext = null; NAV.mode = n ? 'replace' : null; if (n && n.buyStock) openBuy(n.id, n.from, n.reel, 'l'); else if (n) go(n); else goBack(); });
  const sel = document.getElementById('cmpsel'); if (sel) sel.addEventListener('change', () => { state.cmpB = sel.value; rerender(true); });
  if (state.screen === 'fundbuy') bindFundBuy(app);
  if (state.screen === 'goldbuy') bindGoldBuy(app);
}
/* every first simulated buy goes through the 3-question quiz first */
function startBuy(next){
  if (!quizPassed()){ go({screen:'quiz', qi:0, qa:null, quizNext:next, back:next.back}); return; }
  go(next);
}
