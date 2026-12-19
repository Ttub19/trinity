/* PWA: the manifest, what the service worker stores, and that every file it stores is in the repo. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const {load, check, done} = require('./_load');
const root = path.join(__dirname, '..');
const c = load(['sw.js'], {URL, self:{location:{href:'https://ttub19.github.io/trinity/sw.js?v=20261219r7'}}});
const swRoute = c.swRoute, swShellUrls = c.swShellUrls;
const scope = 'https://ttub19.github.io/trinity/';

check('cache name carries the build', vm.runInContext('SW_CACHE', c) === 'trinity-20261219r7');
check('page is network-first', swRoute(scope, 'GET', 'navigate', scope) === 'network');
check('index.html is network-first', swRoute(scope + 'index.html', 'GET', 'no-cors', scope) === 'network');
check('price data is network-first', swRoute(scope + 'data/eod.csv', 'GET', 'cors', scope) === 'network');
check('versioned script is cache-first', swRoute(scope + 'js/24-port.js?v=20261219r7', 'GET', 'no-cors', scope) === 'cache');
check('AI Worker is never stored', swRoute('https://trinity-ai.txrxpxn190.workers.dev/market', 'POST', 'cors', scope) === 'skip');
check('AI Worker GET is never stored', swRoute('https://trinity-ai.txrxpxn190.workers.dev/', 'GET', 'cors', scope) === 'skip');
check('Google Fonts are not stored', swRoute('https://fonts.gstatic.com/s/x.woff2', 'GET', 'cors', scope) === 'skip');
check('organizer CSV is never stored', swRoute(scope + 'local-data/SET100.csv', 'GET', 'cors', scope) === 'skip');
check('other paths on the same host are not touched', swRoute('https://ttub19.github.io/other/app.js', 'GET', 'no-cors', scope) === 'skip');
check('POST is skipped', swRoute(scope + 'data/eod.csv', 'POST', 'cors', scope) === 'skip');
check('works on localhost root too', swRoute('http://localhost:8000/css/tokens.css?v=1', 'GET', 'no-cors', 'http://localhost:8000/') === 'cache');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const shell = swShellUrls(html);
check('shell list finds the scripts', shell.some(u => u.startsWith('js/37-pwa.js?v=')) && shell.some(u => u.startsWith('css/tokens.css?v=')));
check('shell list skips other sites', shell.every(u => !/^https?:/.test(u)));
const extra = vm.runInContext('SW_EXTRA', c).filter(u => u !== './');
const missing = [...shell, ...extra].map(u => u.split('?')[0]).filter(f => !fs.existsSync(path.join(root, f)));
check('every stored file exists ' + missing.join(','), missing.length === 0);
check('every script has the same ?v=', new Set(shell.filter(u => /\.(js|css)\?v=/.test(u)).map(u => u.split('?v=')[1])).size === 1);
check('page registers the worker', html.includes('js/37-pwa.js?v=') && fs.readFileSync(path.join(root, 'js/37-pwa.js'), 'utf8').includes("register('sw.js?v="));
check('iOS home-screen tags', html.includes('apple-mobile-web-app-capable') && html.includes('apple-mobile-web-app-title'));

const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
check('manifest is relative so it works under /trinity/', m.start_url === './' && m.scope === './');
check('manifest opens standalone', m.display === 'standalone');
check('manifest has 192 and 512 icons', ['192x192', '512x512'].every(s => m.icons.some(i => i.sizes === s && i.purpose !== 'maskable')));
check('manifest has a maskable icon', m.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'));
check('manifest icons exist', m.icons.every(i => fs.existsSync(path.join(root, i.src))));
done();
