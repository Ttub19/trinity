const {check, done} = require('./_load');
const fs = require('fs'), path = require('path');
/* GLOSS is a const; read it straight out of the data file */
const src = fs.readFileSync(path.join(__dirname, '..', 'js/02-data-stocks.js'), 'utf8');
const m = /const GLOSS = (\[[\s\S]*?\n\]);/.exec(src);
check('GLOSS found', !!m);
const G = eval(m[1]);
G.forEach(([term, hint, body]) => {
  check(term + ': has short meaning', typeof hint === 'string' && hint.trim().length > 0);
  check(term + ': body has a numeric example', typeof body === 'string' && /เช่น|ตัวอย่าง/.test(body) && /\d/.test(body));
  const lines = body.split('\n');
  check(term + ': 3 short lines (what / example / how)', lines.length === 3 && /^คืออะไร:/.test(lines[0]) && /^ตัวอย่าง:/.test(lines[1]) && /^ใช้ยังไง:/.test(lines[2]));
  check(term + ': each line under 140 chars', lines.every(l => l.length <= 140));
  check(term + ': no forecast words', !/คาดว่า|คาดการณ์|จะขึ้น|จะลง/.test(body));
});
const en = fs.readFileSync(path.join(__dirname, '..', 'js/31-i18n.js'), 'utf8');
const E = eval(/var GLOSS_EN = (\[[\s\S]*?\n\]);/.exec(en)[1]);
check('English list has the same number of terms', E.length === G.length);
check('English bodies use What / Example / How to use', E.every(([, , b]) => /^What:[^\n]*\nExample:[^\n]*\nHow to use:/.test(b)));
const get = k => (G.find(g => g[0] === k) || [])[2] || '';
check('หุ้น explained first', G[0][0] === 'หุ้น');
check('กำไรขั้นต้น mentions ต้นทุน', get('กำไรขั้นต้น').includes('ต้นทุน'));
check('กำไรสุทธิ mentions หัก', get('กำไรสุทธิ').includes('หัก'));
check('กำไรปกติ present with example', /\d/.test(get('กำไรปกติ')));
done();
