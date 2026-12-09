// Worker /tts with Botnoi: run with `node tests/botnoi.test.mjs`. Fakes fetch and the Cloudflare cache; no network.
let fails = 0;
const check = (n, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + n); if (!ok) fails++; };
const store = new Map();
globalThis.caches = {default:{match:async r => store.get(r.url)?.clone(), put:async (r, res) => { store.set(r.url, res); }}};
let calls = [], mode = 'ok';
globalThis.fetch = async (url, init = {}) => {
  url = String(url); calls.push({url, init});
  if (url.includes('api-voice.botnoi.ai')){
    if (mode === 'nopoints') return new Response('{"detail":"not enough points"}', {status:404});
    if (mode === 'busy') return new Response('{}', {status:429});
    return new Response(JSON.stringify({text:'x', audio_url:'https://files.botnoi.example/a.mp3', point:10}), {status:200});
  }
  if (url.startsWith('https://files.botnoi.example/')) return new Response(new Uint8Array([73, 68, 51, 1, 2, 3]), {status:200, headers:{'Content-Type':'audio/mpeg'}});
  if (url.includes('generativelanguage.googleapis.com')) return new Response(JSON.stringify({candidates:[{content:{parts:[{inlineData:{data:btoa('\0\0\0\0')}}]}}]}), {status:200});
  return new Response('nope', {status:500});
};
const worker = (await import('../worker/worker.js')).default;
const env = {BOTNOI_TOKEN:'test-token', GEMINI_API_KEY:'g', ALLOWED_ORIGINS:'https://ttub19.github.io'};
const ctx = {waitUntil:p => p};
const ask = (text, e = env) => worker.fetch(new Request('https://w.example/tts', {method:'POST', headers:{'Content-Type':'application/json', Origin:'https://ttub19.github.io'}, body:JSON.stringify({text})}), e, ctx);

let r = await ask('สวัสดีครับ น้องฮูกเอง');
check('Botnoi answers with mp3', r.status === 200 && r.headers.get('Content-Type') === 'audio/mpeg' && r.headers.get('X-TTS-Engine') === 'botnoi');
const b = calls.find(c => c.url.includes('generate_audio_v4'));
check('key sent in botnoi-token header (server side only)', b && b.init.headers['botnoi-token'] === 'test-token');
const body = JSON.parse(b.init.body);
check('request: V4, Thai, mp3, default speaker 7 (Alan), volume 100%', body.language === 'th' && body.type_media === 'mp3' && body.speaker === '7' && body.speed === 1 && body.volume === 100 && body.save_file === 'true');
check('audio bytes passed through', (await r.arrayBuffer()).byteLength === 6);

calls = [];
r = await ask('สวัสดีครับ น้องฮูกเอง');
check('same line again comes from cache (no Botnoi call, no points)', r.status === 200 && !calls.some(c => c.url.includes('botnoi')));

mode = 'nopoints'; calls = [];
r = await ask('ไม่มีแต้มแล้ว');
check('out of points → falls back to Gemini', r.status === 200 && r.headers.get('Content-Type') === 'audio/wav' && calls.some(c => c.url.includes('generativelanguage')));
mode = 'busy';
r = await ask('ยุ่งอยู่');
check('busy (429) → falls back to Gemini', r.status === 200 && r.headers.get('Content-Type') === 'audio/wav');
r = await ask('ไม่มีอะไรเลย', {BOTNOI_TOKEN:'t', ALLOWED_ORIGINS:'https://ttub19.github.io'});
check('Botnoi failing and no Gemini key → 503, page uses device voice', r.status === 503);

mode = 'ok'; calls = [];
r = await ask('โทรมาที่ 0812345678');
check('personal data is never sent to a voice service', r.status === 400 && !calls.length);
r = await ask('ก'.repeat(401));
check('over 400 chars refused', r.status === 413);
r = await ask('ใช้ Gemini', {GEMINI_API_KEY:'g', ALLOWED_ORIGINS:'https://ttub19.github.io'});
check('no Botnoi token → Gemini as before', r.status === 200 && r.headers.get('Content-Type') === 'audio/wav');
r = await ask('ตั้งเสียงเอง', {...env, BOTNOI_SPEAKER:'8', BOTNOI_SPEED:'5'});
const b2 = JSON.parse(calls.filter(c => c.url.includes('generate_audio_v4')).pop().init.body);
check('speaker and speed from settings (speed capped at 2)', b2.speaker === '8' && b2.speed === 2);
calls = [];
r = await ask('ใช้เสียงรุ่น V2', {...env, BOTNOI_VERSION:'v2'});
const b3 = calls.find(c => c.url.includes('generate_audio_v2'));
const v2 = b3 && JSON.parse(b3.init.body);
check('BOTNOI_VERSION v2 → V2 route, default speaker 64, volume 1', r.status === 200 && v2 && v2.speaker === '64' && v2.volume === 1 && v2.save_file === 'True');
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
