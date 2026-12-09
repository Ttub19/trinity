const {load, check, done} = require('./_load');
const fs = require('fs'), path = require('path');
/* GLOSS is a const; read it straight out of the data file */
const src = fs.readFileSync(path.join(__dirname, '..', 'js/02-data-stocks.js'), 'utf8');
const m = /const GLOSS = (\[[\s\S]*?\n\]);/.exec(src);
check('GLOSS found', !!m);
const G = eval(m[1]);
G.forEach(([term, hint, body]) => {
  check(term + ': has short meaning', typeof hint === 'string' && hint.trim().length > 0);
  check(term + ': body has a numeric example', typeof body === 'string' && /เช่น|ตัวอย่าง/.test(body) && /\d/.test(body));
});
const get = k => (G.find(g => g[0] === k) || [])[2] || '';
check('กำไรขั้นต้น mentions ต้นทุน', get('กำไรขั้นต้น').includes('ต้นทุน'));
check('กำไรสุทธิ mentions หัก', get('กำไรสุทธิ').includes('หัก'));
check('กำไรปกติ present with example', /\d/.test(get('กำไรปกติ')));
done();
