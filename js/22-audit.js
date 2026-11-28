/* ================= audit log of every AI answer =================
   What a regulator or the broker's compliance team needs to check an answer later:
   when, where in the app, the question, the answer, what the rule check found, which facts were cited,
   which model answered, which data version it saw, and a fingerprint of the exact instructions sent.
   Each record also carries the fingerprint of the record before it, so a record that is edited or
   removed later breaks the chain and "ตรวจความครบถ้วน" shows where.
   Demo: kept in this browser only (newest 300). Real version: written to the broker's server and kept at least 2 years. */
const AUDIT_KEY = 'trinity.ailog.v1';
const AUDIT_MAX = 300;
const APP_VERSION = 'Trinity 2.0 เดโม 2026-11-28';
const auditRead = () => { try { const v = JSON.parse(localStorage.getItem(AUDIT_KEY) || 'null'); return v && Array.isArray(v.rows) ? v : {anchor:'', rows:[]}; } catch(e){ return {anchor:'', rows:[]}; } };
function auditSave(v){ try { localStorage.setItem(AUDIT_KEY, JSON.stringify(v)); } catch(e){} }

async function sha256(text){
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch(e){
    /* very old browsers: FNV-1a, marked so nobody mistakes it for SHA-256 */
    let h = 0x811c9dc5; for (const c of text){ h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'fnv-' + h.toString(16).padStart(8, '0');
  }
}
const auditBody = r => JSON.stringify([r.n, r.ts, r.kind, r.where, r.q, r.a, r.problems, r.cites, r.model, r.data, r.promptHash, r.prev]);

/* kinds: ai (passed the check), blocked (failed the check, not shown), rule (answered by rule, no AI),
   pii (not sent: looked like personal data), declined (user chose not to use AI), offline (no AI connected), error */
let auditQueue = Promise.resolve();
function auditLog(e){
  auditQueue = auditQueue.then(async () => {
    const v = auditRead(), last = v.rows[v.rows.length - 1];
    const r = {
      n: last ? last.n + 1 : 1,
      ts: new Date().toISOString(),
      kind: e.kind,
      where: e.where || '',
      q: String(e.q || '').slice(0, 500),
      a: String(e.a || '').slice(0, 2000),
      problems: e.problems || [],
      cites: (e.cites || []).map(c => c.id + ' ' + c.text.slice(0, 120) + ' (ที่มา: ' + c.src + ')'),
      model: e.model || '',
      data: APP_VERSION + ' · ราคา ณ ' + (typeof LIVE !== 'undefined' ? LIVE.asof : '-') + ' · งบปี 2568',
      promptHash: e.prompt ? await sha256(e.prompt) : '',
      prev: last ? last.hash : (v.anchor || 'genesis')
    };
    r.hash = await sha256(auditBody(r));
    v.rows.push(r);
    if (v.rows.length > AUDIT_MAX){ const cut = v.rows.splice(0, v.rows.length - AUDIT_MAX); v.anchor = cut[cut.length - 1].hash; }
    auditSave(v);
  }).catch(() => {});
  return auditQueue;
}
async function auditVerify(){
  const v = auditRead(); let prev = v.anchor || 'genesis';
  for (const r of v.rows){
    if (r.prev !== prev) return {ok:false, at:r.n, why:'ลำดับขาดหาย มีบันทึกถูกลบหรือสลับ'};
    if (await sha256(auditBody(r)) !== r.hash) return {ok:false, at:r.n, why:'เนื้อหาถูกแก้ไขหลังบันทึก'};
    prev = r.hash;
  }
  return {ok:true, count:v.rows.length};
}

/* ---------- the page (Profile → บันทึกการตอบของ AI) ---------- */
const AUDIT_KIND = {
  ai:['c-good', 'ตอบแล้ว ✓'], blocked:['c-crit', 'ไม่แสดง (ข้อมูลไม่ตรง)'], rule:['c-info', 'แอปตอบเอง'],
  pii:['c-warn', 'กันข้อมูลส่วนตัว'], declined:['c-info', 'ผู้ใช้ปิด AI'], offline:['c-info', 'ไม่ได้ต่อ AI'], error:['c-warn', 'AI ขัดข้อง']
};
function auditPage(){
  const v = auditRead(), rows = v.rows.slice().reverse();
  const count = k => v.rows.filter(r => r.kind === k).length;
  const fmtTs = iso => new Date(iso).toLocaleString('th-TH', {dateStyle:'medium', timeStyle:'medium'});
  return `<div class="pfwrap auditpg">
    <p class="hintline audintro">ทุกคำถามที่ถึงน้องฮูกถูกบันทึกพร้อมผลตรวจ ที่มา รุ่น AI และรุ่นข้อมูล เพื่อตรวจสอบย้อนหลังได้ เดโมนี้เก็บในเบราว์เซอร์เครื่องนี้ ${AUDIT_MAX} รายการล่าสุด เวอร์ชันจริงจะเก็บบนระบบของโบรกเกอร์อย่างน้อย 2 ปี</p>
    <div class="audstats">
      <div><b class="num">${v.rows.length}</b><span>ทั้งหมด</span></div>
      <div><b class="num">${count('ai')}</b><span>ตอบแล้ว</span></div>
      <div><b class="num">${count('blocked')}</b><span>ไม่แสดง (ข้อมูลไม่ตรง)</span></div>
      <div><b class="num">${count('rule') + count('pii')}</b><span>แอปตอบเองหรือกันข้อมูล</span></div>
    </div>
    <div class="audbtns">
      <button type="button" class="btn" data-audit="verify">ตรวจความครบถ้วน</button>
      <button type="button" class="ghost" data-audit="export"${v.rows.length ? '' : ' disabled'}>ดาวน์โหลด (JSON)</button>
    </div>
    <p class="hintline" id="audres" role="status"></p>
    ${rows.length ? `<ol class="audlist">${rows.map(r => {
      const [cls, label] = AUDIT_KIND[r.kind] || ['c-info', r.kind];
      return `<li><details><summary><span class="audtop"><span class="chip ${cls}">${label}</span><time datetime="${r.ts}">${fmtTs(r.ts)}</time></span><b>${esc(r.q || '-')}</b><small>#${r.n} · ${esc(r.where)}</small></summary>
        <dl>
          ${r.a ? `<dt>คำตอบ${r.kind === 'blocked' ? ' (ไม่ได้แสดงให้ผู้ใช้เห็น)' : ''}</dt><dd>${esc(r.a)}</dd>` : ''}
          ${r.problems.length ? `<dt>ผลตรวจ</dt><dd>${esc(r.problems.join(' · '))}</dd>` : ''}
          ${r.cites.length ? `<dt>ที่มาที่อ้าง</dt><dd>${r.cites.map(esc).join('<br>')}</dd>` : ''}
          ${r.model ? `<dt>รุ่น AI</dt><dd>${esc(r.model)}</dd>` : ''}
          <dt>รุ่นข้อมูล</dt><dd>${esc(r.data)}</dd>
          ${r.promptHash ? `<dt>ลายนิ้วมือคำสั่งที่ส่งให้ AI (SHA-256)</dt><dd class="hash">${r.promptHash}</dd>` : ''}
          <dt>ลายนิ้วมือบันทึกนี้</dt><dd class="hash">${r.hash}</dd>
        </dl></details></li>`;
    }).join('')}</ol>` : `<p class="audempty">ยังไม่มีบันทึก ลองถามน้องฮูกในแท็บ "ถาม AI" ของหุ้นตัวไหนก็ได้</p>`}
    ${v.rows.length ? `<button type="button" class="textbtn auddel" data-audit="clear">ล้างบันทึกในเครื่องนี้</button>` : ''}
  </div>`;
}
function bindAudit(){
  const app = document.getElementById('app'), out = document.getElementById('audres');
  app.querySelectorAll('[data-audit]').forEach(b => b.addEventListener('click', async () => {
    const act = b.dataset.audit;
    if (act === 'verify'){
      out.textContent = 'กำลังตรวจ...';
      await auditQueue;
      const r = await auditVerify();
      out.textContent = r.ok ? `ครบถ้วน: ${r.count} รายการ ไม่มีรายการไหนถูกแก้ ลบ หรือสลับลำดับ` : `ไม่ครบถ้วนที่รายการ #${r.at}: ${r.why}`;
      out.className = 'hintline ' + (r.ok ? 'audok' : 'audbad');
    }
    if (act === 'export'){
      const v = auditRead();
      const blob = new Blob([JSON.stringify({app:APP_VERSION, exported:new Date().toISOString(), anchor:v.anchor, rows:v.rows}, null, 2)], {type:'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trinity-ai-log.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if (act === 'clear'){
      if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'กดอีกครั้งเพื่อยืนยันการล้าง (ย้อนกลับไม่ได้)'; return; }
      try { localStorage.removeItem(AUDIT_KEY); } catch(e){}
      rerender();
    }
  }));
}
