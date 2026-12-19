/* Install the app on a phone (PWA). Registers sw.js with this build's ?v= so a new build replaces the
   stored copy, and keeps the browser's "install" offer so the profile screen can show an install row.
   Only on https or localhost: browsers refuse a service worker anywhere else. */
const PWA_VER = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') || 'dev'; } catch(e){ return 'dev'; } })();
let PWA_PROMPT = null;

function pwaInstalled(){
  try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch(e){ return false; }
}
function pwaIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent || '') && !/crios|fxios/i.test(navigator.userAgent || ''); }
/* 'installed' | 'ready' (browser offers install) | 'ios' (Share > Add to Home Screen) | 'none' */
function pwaState(){
  if (pwaInstalled()) return 'installed';
  if (PWA_PROMPT) return 'ready';
  if (pwaIOS()) return 'ios';
  return 'none';
}
function pwaRowHTML(){
  const s = pwaState();
  if (s === 'none' || typeof mrow !== 'function') return '';
  if (s === 'installed') return `<div class="mrow static"><span class="mic">${IC.phone || IC.info}</span><span class="mtx"><b>${t('pwa.title')}</b><small>${t('pwa.done')}</small></span><span class="chip c-good">${t('pwa.doneChip')}</span></div>`;
  return mrow(IC.phone ? 'phone' : 'info', t('pwa.title'), t(s === 'ios' ? 'pwa.ios' : 'pwa.sub'), '', 'data-pwainstall');
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(PWA_VER)).catch(() => { /* app still works without it */ });
  });
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function'){
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA_PROMPT = e; if (state.screen === 'profile') rerender(true); });
  window.addEventListener('appinstalled', () => { PWA_PROMPT = null; if (state.screen === 'profile') rerender(true); });
  document.addEventListener('click', async e => {
    if (!e.target.closest || !e.target.closest('[data-pwainstall]')) return;
    if (PWA_PROMPT){
      const p = PWA_PROMPT; PWA_PROMPT = null;
      try { await p.prompt(); await p.userChoice; } catch(err){ /* closed */ }
      rerender(true);
    } else if (typeof toast === 'function') toast(t('pwa.ios'));
  });
}
