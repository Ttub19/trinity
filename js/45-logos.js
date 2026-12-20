/* Brand and fund-manager logos (assets/logos/, downloaded once by tools/logos.mjs from Wikimedia Commons; see
   assets/logos/credits.json). Logos are trademarks of their owners and only show which company a row is about.
   A key without a file gets a letter badge tinted like the row's category. Stocks use their ticker as the key;
   funds use their manager (AMC_LOGO). */
/* stock files are 's-<ticker>' (a bare COM7.png is a reserved name on Windows) */
const LOGO_KEYS = new Set(['s-CPALL', 's-ADVANC', 's-OR', 's-KBANK', 's-TRUE', 's-CRC', 's-MINT', 's-M', 's-COM7',
  'amc-kasikorn', 'amc-scb', 'amc-krungsri', 'amc-bbl', 'amc-abrdn',
  's-CBG', 's-OSP', 's-MAJOR', 'amc-ktb', 'amc-lh', 'amc-bcap', 'amc-one', 'amc-dao']);
/* files given by the team, already cut as a full round tile with the brand's own background: shown edge to edge */
const LOGO_FULL = new Set(['s-CBG', 's-OSP', 's-MAJOR', 'amc-ktb', 'amc-lh', 'amc-bcap', 'amc-one', 'amc-dao']);
const AMC_LOGO = {'บลจ.กสิกรไทย':'amc-kasikorn', 'บลจ.ไทยพาณิชย์':'amc-scb', 'บลจ.กรุงศรี':'amc-krungsri', 'บลจ.บัวหลวง':'amc-bbl', 'บลจ.อเบอร์ดีน':'amc-abrdn',
  'บลจ.กรุงไทย':'amc-ktb', 'บลจ.แลนด์ แอนด์ เฮ้าส์':'amc-lh', 'บลจ.บางกอกแคปปิตอล':'amc-bcap', 'บลจ.วรรณ':'amc-one', 'บลจ.ดาโอ':'amc-dao'};
function logoHTML(key, letter, cls){
  return LOGO_KEYS.has(key)
    ? `<span class="lg ${LOGO_FULL.has(key) ? 'lg-full ' : ''}${cls || ''}" aria-hidden="true"><img src="assets/logos/${key}.png" alt="" loading="lazy" decoding="async" width="40" height="40"></span>`
    : `<span class="lg lg-letter ${cls || ''}" aria-hidden="true">${esc(letter || '?')}</span>`;
}
function stockLogo(id, cls){ const s = IPOS[id]; return s ? logoHTML('s-' + s.ticker, [...s.brand.split(' · ')[0]][0], 'c-' + s.cat + ' ' + (cls || '')) : ''; }
function fundLogo(id, cls){ const f = FUNDS[id]; return f ? logoHTML(AMC_LOGO[f.amc], [...(f.code || '?')][0], 'lg-fund ' + (cls || '')) : ''; }
if (typeof rerender === 'function' && typeof document !== 'undefined' && document.getElementById && document.getElementById('app')) rerender(true);
