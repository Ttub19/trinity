/* Loads browser scripts (js/*.js) into a sandbox so Node tests can call their global functions. No DOM. */
const fs = require('fs'), path = require('path'), vm = require('vm');
function load(files, extra = {}){
  const noop = () => {};
  const el = () => ({addEventListener:noop, querySelector:() => null, querySelectorAll:() => [], classList:{toggle:noop, add:noop, remove:noop}, dataset:{}, style:{}});
  const ctx = {
    console, Math, Number, String, JSON, Date, Object, Array, isNaN, parseInt, parseFloat, setTimeout, clearTimeout,
    document:{addEventListener:noop, getElementById:() => null, querySelector:() => null, querySelectorAll:() => [], documentElement:{lang:'th'}, createElement:el},
    localStorage:{_s:{}, getItem(k){ return this._s[k] ?? null; }, setItem(k, v){ this._s[k] = String(v); }},
    location:{hostname:'example.github.io', search:''},
    state:{}, esc:s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c])),
    nf:(n, d = 2) => Number(n).toLocaleString('en-US', {minimumFractionDigits:d, maximumFractionDigits:d}),
    ...extra
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, {filename:f});
  return ctx;
}
let fails = 0;
function check(name, ok){ console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; }
function done(){ if (fails){ console.log(fails + ' failed'); process.exit(1); } console.log('all passed'); }
module.exports = {load, check, done};
