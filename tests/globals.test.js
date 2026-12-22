/* Every script in index.html shares one global scope: a top-level name declared twice (const/let/class, or
   const vs function) stops the later file from loading at all. Run: node tests/globals.test.js */
const fs = require('fs'), path = require('path');
const {check, done} = require('./_load');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m => m[1]);
const seen = {}, clashes = [], twice = [];
/* 42-tx.js replaces the older row in 24-port.js on purpose */
const REPLACED = ['txRowHTML'];
for (const f of files){
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  for (const m of src.matchAll(/^(const|let|class|function|var)\s+([A-Za-z_$][\w$]*)/gm)){
    const [, kind, name] = m, prev = seen[name];
    /* var + function, or var twice, is allowed by JS; anything with const/let/class is a load error */
    if (prev && (kind === 'const' || kind === 'let' || kind === 'class' || prev.kind === 'const' || prev.kind === 'let' || prev.kind === 'class')) clashes.push(`${name}: ${prev.f} (${prev.kind}) and ${f} (${kind})`);
    /* two functions with one name load fine, but the later one silently replaces the earlier one */
    if (prev && kind === 'function' && prev.kind === 'function' && !REPLACED.includes(name)) twice.push(`${name}: ${prev.f} and ${f}`);
    if (!prev) seen[name] = {f, kind};
  }
}
check(`${files.length} scripts in index.html, no top-level name declared twice` + (clashes.length ? ': ' + clashes.join('; ') : ''), clashes.length === 0 && files.length > 30);
check('no function silently replaced by a later file' + (twice.length ? ': ' + twice.join('; ') : ''), twice.length === 0);
done();
