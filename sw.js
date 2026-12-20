/* Trinity 2.0 service worker: lets the app install to a phone's home screen and open without a network.
   The page registers it as sw.js?v=<build>, so each new build (the ?v= on every script and stylesheet)
   gets its own cache, and the old one is deleted when the new worker takes over.
   What it never stores: anything from another site (the AI Worker, Google Fonts), anything that is not a GET,
   and the organizer's price file under local-data/. */
const SW_VER = new URL(self.location.href).searchParams.get('v') || 'dev';
const SW_CACHE = 'trinity-' + SW_VER;
const SW_PREFIX = 'trinity-';
/* Files the HTML does not name but the screens use. index.html adds every css/js link it has. */
const SW_EXTRA = [
  './', 'manifest.webmanifest',
  'data/eod.csv', 'data/eod-meta.json', 'data/intraday.json', 'data/factsheet.json',
  'assets/bg-cmate.svg', 'assets/bg-phat.svg', 'assets/bg-spack.svg',
  'assets/reel-cmate.svg', 'assets/reel-phat.svg', 'assets/reel-spack.svg',
  'assets/brand/trinity-icon-192.png', 'assets/brand/trinity-icon-512.png',
  'assets/brand/trinity-maskable-192.png', 'assets/brand/trinity-maskable-512.png',
  'assets/brand/apple-touch-icon.png', 'assets/brand/favicon-32.png',
  'assets/brand/trinity-mark.png', 'assets/brand/owly-mark.png',
  /* brand and fund-manager logos (js/45-logos.js) */
  'assets/logos/s-ADVANC.png', 'assets/logos/s-COM7.png', 'assets/logos/s-CPALL.png', 'assets/logos/s-CRC.png', 'assets/logos/s-KBANK.png', 'assets/logos/s-M.png', 'assets/logos/s-MINT.png', 'assets/logos/s-OR.png', 'assets/logos/s-TRUE.png',
  'assets/logos/s-CBG.png', 'assets/logos/s-OSP.png', 'assets/logos/s-MAJOR.png', 'assets/logos/amc-ktb.png', 'assets/logos/amc-lh.png', 'assets/logos/amc-bcap.png', 'assets/logos/amc-one.png', 'assets/logos/amc-dao.png', 'assets/logos/amc-abrdn.png', 'assets/logos/amc-bbl.png', 'assets/logos/amc-kasikorn.png', 'assets/logos/amc-krungsri.png', 'assets/logos/amc-scb.png'
];

/* How one request is served: 'skip' (browser handles it, nothing stored), 'network' (fresh first, the
   stored copy when offline), or 'cache' (stored copy first: the file name carries its version). */
function swRoute(url, method, mode, scope){
  if (method !== 'GET') return 'skip';
  const u = new URL(url), s = new URL(scope);
  if (u.origin !== s.origin || !u.pathname.startsWith(s.pathname)) return 'skip';
  const p = u.pathname.slice(s.pathname.length);
  if (p.startsWith('local-data/') || p === 'sw.js') return 'skip';
  if (mode === 'navigate' || p === '' || p.endsWith('.html') || p.startsWith('data/') || p.endsWith('.webmanifest')) return 'network';
  return 'cache';
}

/* The css/js links in index.html, as written there (with their ?v=). */
function swShellUrls(html){
  const out = [];
  html.replace(/(?:href|src)="([^"#]+)"/g, (m, u) => {
    if (!/^(?:https?:|data:|\/\/|mailto:)/.test(u) && /\.(?:css|js|png|svg|webp|jpg)(?:\?|$)/.test(u)) out.push(u);
    return m;
  });
  return out;
}

if (typeof self.addEventListener === 'function' && typeof caches !== 'undefined'){
  self.addEventListener('install', e => {
    e.waitUntil((async () => {
      const cache = await caches.open(SW_CACHE);
      let urls = SW_EXTRA.slice();
      try {
        const res = await fetch('./', {cache:'reload'});
        if (res.ok){ await cache.put('./', res.clone()); urls = urls.concat(swShellUrls(await res.text())); }
      } catch(err){ /* offline at install: the shell is stored as pages are opened */ }
      /* One missing file must not stop the app from installing. */
      await Promise.allSettled([...new Set(urls)].map(u => cache.add(new Request(u, {cache:'reload'}))));
      await self.skipWaiting();
    })());
  });

  self.addEventListener('activate', e => {
    e.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k.startsWith(SW_PREFIX) && k !== SW_CACHE).map(k => caches.delete(k)));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', e => {
    const req = e.request, how = swRoute(req.url, req.method, req.mode, self.registration.scope);
    if (how === 'skip') return;
    e.respondWith((async () => {
      const cache = await caches.open(SW_CACHE);
      if (how === 'cache'){
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }
      try {
        const res = await fetch(req);
        if (res.ok && res.type === 'basic') cache.put(req.mode === 'navigate' ? './' : req, res.clone());
        return res;
      } catch(err){
        const hit = await cache.match(req.mode === 'navigate' ? './' : req, {ignoreSearch: req.mode === 'navigate'});
        if (hit) return hit;
        throw err;
      }
    })());
  });
}
