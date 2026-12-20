const FUND_ICON = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 9.5L11 4l7 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v6.5M9.3 10v6.5M12.7 10v6.5M16 10v6.5M3.5 18.5h15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function starIcon(on){ return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6l2.2 4.7 5.1.7-3.7 3.6.9 5.1L10 14.2l-4.5 2.4.9-5.1L2.7 8l5.1-.7z" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`; }
function starBtn(id){
  const on = state.watch.includes(id);
  return `<button type="button" class="star" data-watch="${id}" aria-pressed="${on}" aria-label="${t(on ? 'fd.unwatchAria' : 'fd.watchAria', {c:FUNDS[id].code})}">${starIcon(on)}</button>`;
}
function stockChip(id){ const s = IPOS[id]; return `<button type="button" class="hold" data-open="${id}"><b>${s.ticker}</b><span>${esc(s.brand.split(' · ')[0])}</span></button>`; }
function fundCard(id){
  const f = FUNDS[id], ix = f.index ? INDEXES[f.index] : null, st = fundStatus(f);
  const body = ix ? `
    <span class="fund-m">${esc(f.amc)} · ${t('fd.tracksIx', {ix:f.index})}${f.type === 'ipo' ? ' · RMF' : ''}</span>
    <span class="fund-brands">${ix.stocks.slice(0, 5).map(s => `<i>${IPOS[s].ticker}</i>`).join('')}${ix.stocks.length > 5 ? `<i class="more">+${ix.stocks.length - 5}</i>` : ''}</span>
    <span class="fund-n">${t('fd.inApp', {n:`<b class="num">${ix.stocks.length}</b>`})}${f.type === 'ipo' ? t('fd.whenStarts') : ''}</span>`
    : `
    <span class="fund-m">${esc(f.amc)}</span>
    <span class="fund-tag">${esc(f.tag)}</span>
    <span class="fund-n">${f.min ? t('fd.minBaht', {n:`<b class="num">${f.min.toLocaleString('en-US')}</b>`}) : t('fd.minSee')} · ${f.risk ? t('fd.riskOf8', {n:`<b class="num">${f.risk}</b>`}) : t('fd.riskSee')}${f.term ? ` · ${t('fd.term')} <b>${dl(f.term)}</b>` : ''}</span>`;
  return `<div class="fundwrap"><button type="button" class="fund" data-fund="${id}">
    <span class="fund-top"><span class="fcode">${f.code}</span><span class="chip c-info">${dl(f.kind)}</span></span>
    <b>${esc(f.name)}</b>${body}
    ${st ? `<span class="fund-st"><span class="chip ${st.cls}">${fundLabel(st, f)}</span><span>${t('fd.offer', {p:fmtPL(f)})}</span></span>` : ''}
  </button>${starBtn(id)}</div>`;
}
/* filter labels and intros are keys, looked up when the screen draws */
const FUND_FILTERS = ['all', 'SET50', 'SET100', 'SETHD'];
const ffLabel = k => k === 'all' ? t('fd.all') : k === 'SETHD' ? t('fd.highDiv') : k;
const KINDS = ['easy', 'tax', 'all', 'term', 'general'];
const ixAsof = () => LANG === 'en' ? t('fd.ixAsof') : INDEX_ASOF;
function fundsOfKind(k, filt){
  const all = Object.keys(FUNDS);
  const rank = id => { const f = FUNDS[id], st = fundStatus(f); return !st ? 1 : st.s === 'closed' ? 2 : 0; };
  const byClose = (a, b) => rank(a) - rank(b) || (FUNDS[a].to || '9999').localeCompare(FUNDS[b].to || '9999');
  if (k === 'easy' && typeof startFunds === 'function') return startFunds();
  if (k === 'tax' && typeof taxFunds === 'function') return taxFunds();
  if (k === 'term') return all.filter(id => FUNDS[id].type === 'term').sort(byClose);
  if (k === 'general') return all.filter(id => FUNDS[id].type === 'general' && (filt === 'all' || FUNDS[id].index === filt));
  return all.sort(byClose);
}
const kindCount = k => fundsOfKind(k, 'all').filter(i => { const st = fundStatus(FUNDS[i]); return !st || st.s !== 'closed'; }).length;
function fundsScreen(){
  const ft = state.ft === 'watch' ? 'watch' : 'ipo', filt = state.ff || 'all';
  const fv = KINDS.includes(state.fv) ? state.fv : 'easy';
  const soon = state.watch.filter(id => { const s = fundStatus(FUNDS[id]); return s && s.s === 'open' && s.left <= 2; });
  const watchEmpty = `<div class="card watch-empty"><img src="${OWL}" alt="" width="56" height="56"><p><b>${t('fd.watchNone')}</b><br>${t('fd.watchNoneSub')}</p><button class="btn" type="button" data-ft="ipo">${t('fd.seeIpo')}</button></div>`;
  let body;
  if (ft === 'watch'){
    body = `${soon.length ? `<p class="ftintro warn">${t('fd.soonWarn', {n:soon.length, c:soon.map(id => FUNDS[id].code).join(', ')})}</p>` : ''}
    <div class="sec-title"><h2>${t('fd.watched')}</h2><em>${t('fd.nFunds', {n:state.watch.length})}</em></div>
    ${state.watch.length ? `<div class="slist">${state.watch.map(fundRow).join('')}</div>` : watchEmpty}
    <p class="disclaimer">${t('fd.watchDisc')}</p>`;
  } else if (typeof fdBodyHTML === 'function'){
    body = fdBodyHTML();   /* mixed layout: js/41-funds.js */
  } else {
    const ids = fundsOfKind(fv, filt);
    body = `<div class="cats kinds" role="group" aria-label="${t('fd.kindsAria')}">${KINDS.map(k => `<button type="button" data-fv="${k}" aria-pressed="${fv === k}">${t('fd.kind.' + k)} <span class="num">${kindCount(k)}</span></button>`).join('')}</div>
    ${fv === 'general' ? `<div class="cats" role="group" aria-label="${t('fd.ffAria')}">${FUND_FILTERS.map(f => `<button type="button" data-ff="${f}" aria-pressed="${filt === f}">${ffLabel(f)}</button>`).join('')}</div>` : ''}
    <div class="sec-title"><h2>${t('fd.head.' + fv)}</h2><em>${t('fd.nFunds', {n:ids.length})}${fv === 'all' || fv === 'term' ? t('fd.byClose') : ''}</em></div>
    <p class="ftintro">${t('fd.intro.' + fv)}</p>
    ${fv === 'easy' && typeof startIntroHTML === 'function' ? startIntroHTML() : ''}${fv === 'tax' && typeof taxCalcCard === 'function' ? taxCalcCard() : ''}
    <div class="slist">${ids.map(fundRow).join('')}</div>
    ${fv === 'all' || fv === 'general' ? `<div class="sec-title"><h2>${t('fd.whatIx')}</h2><em>${t('fd.whatIxSub')}</em></div>
    <div class="group gloss">${Object.values(INDEXES).map(ix => `<details><summary>${ix.name} <span>${esc(dl(ix.plain))}</span></summary><p>${t('fd.ixReview')} ${ix.stocks.map(s => IPOS[s].ticker).join(', ')} <a href="${ix.url}">${t('fd.ixSeeAll')}</a></p></details>`).join('')}</div>` : ''}
    <p class="disclaimer">${fv === 'all' || fv === 'general' ? ixAsof() + ' ' + t('fd.ixDisc') + ' ' : ''}${fv === 'all' || fv === 'term' ? t('fd.offerDisc') + ' ' : ''}${t('fd.notAdvice')}</p>`;
  }
  return `<div class="pgband pg-fund">
    <div class="topband">
    ${appbar()}
    <section class="hero fundhero" aria-label="${t('fd.heroAria')}">
      <h1>${t('fd.hero')}</h1>
      <p>${t('fd.heroSub')}</p>
    </section>
    </div></div>
    <div class="seg fseg two"><div class="track" role="tablist" aria-label="${t('fd.tabsAria')}">${TYPES.map(([k]) => `<button role="tab" type="button" data-ft="${k}" aria-selected="${ft === k}">${t('fd.type.' + k)}${k === 'watch' && state.watch.length ? ` <span class="num">${state.watch.length}</span>` : ''}</button>`).join('')}</div></div>
    ${body}`;
}
function fundScreen(f){
  const ix = f.index ? INDEXES[f.index] : null, st = fundStatus(f), on = state.watch.includes(f.id);
  const kv = f.type === 'tax'
    ? [[t('fd.kvTax'), f.kind], [t('fd.kvMin'), f.min.toLocaleString('en-US') + ` <small>${t('fd.baht')}</small>`], [t('fd.kvRisk'), t('fd.kvOf8', {n:f.risk})]]
    : f.type === 'general'
    ? [[t('fd.kvTracks'), t('fd.kvIndex', {ix:f.index})], [t('fd.kvRisk'), t('fd.kvOf8', {n:f.risk})], [t('fd.kvHow'), f.kind === 'ETF' ? t('fd.kvOnSet') : t('fd.kvInApp')]]
    : [[f.term ? t('fd.kvTerm') : t('fd.kvClose'), dl(f.term) || fmtDL(f.to)], [t('fd.kvMin'), f.min ? f.min.toLocaleString('en-US') + ` <small>${t('fd.baht')}</small>` : `<small>${t('fd.kvSee')}</small>`], [t('fd.kvRisk'), f.risk ? t('fd.kvOf8', {n:f.risk}) : `<small>${t('fd.kvSee')}</small>`]];
  const about = ix ? t('fd.about', {kind:ix.name === 'SETHD' ? t('fd.aboutHd') : t('fd.aboutIx'), ix:ix.name, plain:esc(dl(ix.plain))}) + (f.what ? ' ' + esc(f.what) : '') : esc(f.what);
  const riskTxt = f.risk && RISK_TXT[f.risk] ? (t('fd.riskTxt' + f.risk) || RISK_TXT[f.risk]) : t('fd.riskScale');
  const riskLi = f.risk ? `<li><i></i><b>${t('fd.riskLv', {n:f.risk})}</b><span>${riskTxt}</span></li>` : `<li><i></i><b>${t('fd.riskLvNone')}</b><span>${t('fd.riskLvSee')}</span></li>`;
  const howLi = f.type === 'general' || f.type === 'tax' ? `<li><i></i><b>${esc(f.how)}</b><span>${f.kind === 'ETF' ? t('fd.howEtf') : t('fd.howNav')}</span></li>` : `<li><i></i><b>${esc(f.how)}</b><span>${f.type === 'term' ? t('fd.howTerm') : t('fd.howIpo')}</span></li>`;
  const stocks = ix
    ? `<h3 class="fh">${t('fd.holds')}</h3>${f.type === 'ipo' ? `<p class="small muted fnote" style="margin:0 16px 8px">${t('fd.holdsIpo', {ix:ix.name})}</p>` : ''}
    <div class="holds">${ix.stocks.map(stockChip).join('')}</div>
    <p class="small muted fnote">${t('fd.moreIn')} <a href="${ix.url}">${t('fd.seeFull')}</a> · ${ixAsof()}</p>`
    : `<div class="card"><p class="small" style="margin:0">${esc(f.noStocks || t('fd.seeProspectus'))}</p></div>`;
  return `
    <div class="topbar"><button class="back" type="button" data-backfunds aria-label="${t('fd.back')}"><svg width="20" height="20" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span class="tbr"><span class="chip c-info">${f.kind}</span>${starBtn(f.id)}</span></div>
    <div class="ipohead">
      <div class="m">${f.code} · ${esc(f.amc)}</div>
      <h2>${esc(f.name)}</h2>${thaiNote()}
      ${st ? `<div class="m" style="margin-top:6px"><span class="chip ${st.cls}">${fundLabel(st, f)}</span> ${t('fd.offer', {p:fmtPL(f)})}</div>` : ''}
      <div class="kv">${kv.map(([l, v]) => `<div><span>${l}</span><b class="num" style="font-size:${v.length > 12 ? 13 : 16}px">${v}</b></div>`).join('')}</div>
      <button type="button" class="ghostbtn watchbtn ${on ? 'on' : ''}" data-watch="${f.id}" aria-pressed="${on}">${starIcon(on)}<span>${on ? t('fd.watchingBtn') : t('fd.watchBtn')}</span></button>
    </div>
    <div class="card about"><span class="chip c-info brandtag">${t('fd.what')}</span>
      <p>${about}</p>
      <ul class="money">${riskLi}${howLi}</ul></div>
    ${typeof taxNoteHTML === 'function' ? taxNoteHTML(f) : ''}
    ${typeof factCard === 'function' ? factCard(f) : ''}
    ${typeof secFundCard === 'function' ? secFundCard(f) : ''}
    ${typeof priceChartCard === 'function' ? priceChartCard('fund', f.id) : ''}
    ${typeof scenarioCard === 'function' ? scenarioCard() : ''}
    ${typeof asCard === 'function' && f.type !== 'term' ? asCard('fund', f.id, f.code) : ''}
    ${stocks}
    <div class="card"><ul class="fsrc">${f.srcs.map(([u, n]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}${ix ? `<li><a href="${ix.url}">${t('fd.ixList', {ix:ix.name})}</a></li>` : ''}</ul></div>
    <p class="disclaimer">${t('fd.disc')}</p>
    ${(() => { const st = fundStatus(f), shut = st && st.s !== 'open'; return `<div class="buybar"><div class="tusum"><span>${t('fd.simMoney')}</span><b class="num">${f.min ? t('fd.minBaht', {n:f.min.toLocaleString('en-US')}) : t('fd.byAmount')}</b></div><button class="btn tubtn" type="button" data-buyfund="${f.id}" ${shut ? 'disabled' : ''}>${shut ? fundLabel(st, f) : t('fd.buy')}</button></div>`; })()}`;
}
function fundsOfStockHTML(ipo){
  const ids = fundsHolding(ipo.id);
  const inIx = Object.values(INDEXES).filter(ix => ix.stocks.includes(ipo.id)).map(ix => ix.name);
  const hasIpo = ids.some(id => FUNDS[id].type === 'ipo');
  return `
    <h3>${t('fd.ofStock')}</h3>
    <div class="card fundsof">${ids.length ? `
      <p class="small muted" style="margin:0 0 10px">${t('fd.ofStockIn', {tk:ipo.ticker, ix:inIx.join(' · ')})}</p>
      <div class="fundrow">${ids.map(id => `<button type="button" class="fchip" data-fund="${id}"><b>${FUNDS[id].code}</b><span>${FUNDS[id].index}${FUNDS[id].type === 'ipo' ? ' · IPO' : ''}</span></button>`).join('')}</div>${hasIpo ? `<p class="small muted" style="margin:8px 0 0">${t('fd.ofStockIpo')}</p>` : ''}`
      : `<p class="small" style="margin:0">${t('fd.ofStockNone', {tk:ipo.ticker})}</p>`}
      <p class="small muted" style="margin:10px 0 0">${ixAsof()}</p></div>`;
}


