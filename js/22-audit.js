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
      cites: (e.cites || []).map(c => c.id + ' ' + c.text.slice(0, 120) + ' (' + t('au.src') + ' ' + c.src + ')'),
      model: e.model || '',
      data: t('au.data', {ver:APP_VERSION.replace('เดโม', t('au.demo')), asof:typeof LIVE !== 'undefined' ? LIVE.asof : '-'}),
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
    if (r.prev !== prev) return {ok:false, at:r.n, why:'au.whyChain'};
    if (await sha256(auditBody(r)) !== r.hash) return {ok:false, at:r.n, why:'au.whyEdit'};
    prev = r.hash;
  }
  return {ok:true, count:v.rows.length};
}

/* ---------- the page (Profile → บันทึกการตอบของ AI) ---------- */
/* chip colour per kind; the label is t('au.k.' + kind) */
const AUDIT_KIND = {ai:'c-good', blocked:'c-crit', rule:'c-info', pii:'c-warn', declined:'c-info', offline:'c-info', error:'c-warn'};
function auditPage(){
  const v = auditRead(), rows = v.rows.slice().reverse();
  const count = k => v.rows.filter(r => r.kind === k).length;
  const fmtTs = iso => new Date(iso).toLocaleString(typeof LANG !== 'undefined' && LANG === 'en' ? 'en-GB' : 'th-TH', {dateStyle:'medium', timeStyle:'medium'});
  return `<div class="pfwrap auditpg">
    <p class="hintline audintro">${t('au.intro', {max:AUDIT_MAX})}</p>
    <div class="audstats">
      <div><b class="num">${v.rows.length}</b><span>${t('au.all')}</span></div>
      <div><b class="num">${count('ai')}</b><span>${t('au.answered')}</span></div>
      <div><b class="num">${count('blocked')}</b><span>${t('au.k.blocked')}</span></div>
      <div><b class="num">${count('rule') + count('pii')}</b><span>${t('au.ruleOrPii')}</span></div>
    </div>
    <div class="audbtns">
      <button type="button" class="btn" data-audit="verify">${t('au.verify')}</button>
      <button type="button" class="ghost" data-audit="export"${v.rows.length ? '' : ' disabled'}>${t('au.export')}</button>
    </div>
    <p class="hintline" id="audres" role="status"></p>
    ${rows.length ? `<ol class="audlist">${rows.map(r => {
      const cls = AUDIT_KIND[r.kind] || 'c-info', label = AUDIT_KIND[r.kind] ? t('au.k.' + r.kind) : esc(r.kind);
      return `<li><details><summary><span class="audtop"><span class="chip ${cls}">${label}</span><time datetime="${r.ts}">${fmtTs(r.ts)}</time></span><b>${esc(r.q || '-')}</b><small>#${r.n} · ${esc(r.where)}</small></summary>
        <dl>
          ${r.a ? `<dt>${t('au.answer')}${r.kind === 'blocked' ? ' ' + t('au.notShown') : ''}</dt><dd>${esc(r.a)}</dd>` : ''}
          ${r.problems.length ? `<dt>${t('au.problems')}</dt><dd>${esc(r.problems.join(' · '))}</dd>` : ''}
          ${r.cites.length ? `<dt>${t('au.cites')}</dt><dd>${r.cites.map(esc).join('<br>')}</dd>` : ''}
          ${r.model ? `<dt>${t('au.model')}</dt><dd>${esc(r.model)}</dd>` : ''}
          <dt>${t('au.dataVer')}</dt><dd>${esc(r.data)}</dd>
          ${r.promptHash ? `<dt>${t('au.promptHash')}</dt><dd class="hash">${r.promptHash}</dd>` : ''}
          <dt>${t('au.hash')}</dt><dd class="hash">${r.hash}</dd>
        </dl></details></li>`;
    }).join('')}</ol>` : `<p class="audempty">${t('au.empty')}</p>`}
    ${v.rows.length ? `<button type="button" class="textbtn auddel" data-audit="clear">${t('au.clear')}</button>` : ''}
  </div>`;
}
function bindAudit(){
  const app = document.getElementById('app'), out = document.getElementById('audres');
  app.querySelectorAll('[data-audit]').forEach(b => b.addEventListener('click', async () => {
    const act = b.dataset.audit;
    if (act === 'verify'){
      out.textContent = t('au.checking');
      await auditQueue;
      const r = await auditVerify();
      out.textContent = r.ok ? t('au.ok', {n:r.count}) : t('au.bad', {n:r.at, why:t(r.why)});
      out.className = 'hintline ' + (r.ok ? 'audok' : 'audbad');
    }
    if (act === 'export'){
      const v = auditRead();
      const blob = new Blob([JSON.stringify({app:APP_VERSION, exported:new Date().toISOString(), anchor:v.anchor, rows:v.rows}, null, 2)], {type:'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trinity-ai-log.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    if (act === 'clear'){
      if (b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = t('au.sure'); return; }
      try { localStorage.removeItem(AUDIT_KEY); } catch(e){}
      rerender();
    }
  }));
}
