// Trinity 2.0 AI proxy: a Cloudflare Worker that keeps the Gemini API key off the public web page.
// Secrets and settings (set in the Cloudflare dashboard or with wrangler):
//   GEMINI_API_KEY   (secret)  free key from https://aistudio.google.com/apikey
//   GEMINI_MODEL     (var)     optional, default "gemini-flash-lite-latest" (fast, little thinking: right for short card answers)
//   THINKING_LEVEL   (var)     optional, e.g. "low". Leave empty to use the model's own default
//   FALLBACK_MODEL   (var)     optional, default "gemini-flash-lite-latest": used when the main model is busy (429/500/503)
//   TTS_MODEL        (var)     optional, default "gemini-3.8-flash-lite-tts"  (Thai voice for the /tts route)
//   TTS_VOICE        (var)     optional, default "Charon"  (other voices: Puck, Orus, Kore, Zephyr ...)
//   ALLOWED_ORIGINS  (var)     comma-separated, e.g. "https://ttub19.github.io,http://localhost:5500"
//   TRINITY_API_URL  (var)     optional: Trinity market data endpoint for the /market route. Empty = the app keeps its snapshot
//   TRINITY_API_KEY  (secret)  optional: sent as "Authorization: Bearer ..." to TRINITY_API_URL, never to the page

const MAX_MESSAGES = 20;
const MAX_CHARS = 24000;
const TTS_MAX_CHARS = 400; // one subtitle line at a time keeps each request small and inside the free tier
// Privacy: this Worker stores nothing and logs no request text. It refuses text that looks like personal data
// (Thai ID, phone, e-mail, account or card numbers) even if the page let it through.
const PII = [/(?<!\d)\d[ -]?\d{4}[ -]?\d{5}[ -]?\d{2}[ -]?\d(?!\d)/, /(?<!\d)0[689]\d[ -]?\d{3}[ -]?\d{4}(?!\d)/, /[\w.+-]+@[\w-]+\.[\w.]+/, /(?<!\d)(?:\d[ -]?){10,16}(?!\d)/];
const hasPII = s => PII.some(re => re.test(String(s).replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d))));

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const okOrigin = allowed.length === 0 || allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': okOrigin ? origin || '*' : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, cors);
    if (!okOrigin) return json({ error: 'origin not allowed' }, 403, cors);
    if (new URL(request.url).pathname.replace(/\/+$/, '').endsWith('/market')) return market(request, env, cors);
    if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY is not set' }, 500, cors);

    if (new URL(request.url).pathname.replace(/\/+$/, '').endsWith('/tts')) return tts(request, env, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: 'invalid JSON' }, 400, cors); }
    const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
    if (!messages.length) return json({ error: 'messages required' }, 400, cors);
    const total = messages.reduce((n, m) => n + String(m.content || '').length, 0);
    if (total > MAX_CHARS) return json({ error: 'input too long' }, 413, cors);
    const lastUser = [...messages].reverse().find(m => m.role !== 'assistant');
    if (lastUser && hasPII(String(lastUser.content || '').split('คำถามแรก:').pop())) return json({ error: 'personal data' }, 422, cors);

    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }]
    }));
    // thinking tokens count toward maxOutputTokens, so leave room or the answer gets cut off mid-sentence
    // instructions and card data travel separately from the chat, as Gemini's system instruction
    const system = String(body.system || '').slice(0, MAX_CHARS);
    if (total + system.length > MAX_CHARS * 1.5) return json({ error: 'input too long' }, 413, cors);
    const base = { temperature: 0.4, maxOutputTokens: 2048 };
    if (body.json) base.responseMimeType = 'application/json';
    const call = (model, thinking) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents,
        generationConfig: thinking ? { ...base, thinkingConfig: { thinkingLevel: thinking } } : base
      })
    });

    // main model first. If Google says it is busy or out of quota, answer with the backup model instead of failing
    const model = env.GEMINI_MODEL || 'gemini-flash-lite-latest';
    const backup = env.FALLBACK_MODEL || 'gemini-flash-lite-latest';
    let used = model, res = await call(model, env.THINKING_LEVEL);
    if ([429, 500, 503].includes(res.status) && backup !== model) { used = backup; res = await call(backup, ''); }
    if (res.status === 429) return json({ error: 'rate limited' }, 429, cors);
    if (!res.ok) return json({ error: 'upstream ' + res.status, detail: (await res.text()).slice(0, 300) }, 502, cors);

    const data = await res.json();
    const cand = data.candidates?.[0];
    const text = (cand?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text) return json({ error: 'empty answer', finish: cand?.finishReason || '' }, 502, cors);
    if (cand?.finishReason === 'MAX_TOKENS') return json({ error: 'answer cut off' }, 502, cors);
    return json({ text, model: used }, 200, cors);
  }
};

// POST /tts  {text}  ->  audio/wav (Gemini speech, Thai). The page falls back to the device voice on any error.
async function tts(request, env, cors) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid JSON' }, 400, cors); }
  const text = String(body.text || '').trim();
  if (!text) return json({ error: 'text required' }, 400, cors);
  if (text.length > TTS_MAX_CHARS) return json({ error: 'text too long' }, 413, cors);
  const model = env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Say in Thai, in a calm, friendly, trustworthy tone: ' + text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: env.TTS_VOICE || 'Charon' } } }
      }
    })
  });
  if (res.status === 429) return json({ error: 'rate limited' }, 429, cors);
  if (!res.ok) return json({ error: 'upstream ' + res.status, detail: (await res.text()).slice(0, 300) }, 502, cors);
  const data = await res.json();
  const b64 = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
  if (!b64) return json({ error: 'no audio returned' }, 502, cors);
  const pcm = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); // 24 kHz, 16-bit, mono
  return new Response(wav(pcm, 24000), { status: 200, headers: { ...cors, 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=86400' } });
}

function wav(pcm, rate) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) h.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  w(36, 'data'); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(h.buffer), 0); out.set(pcm, 44);
  return out;
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}

// ---------- /market: Trinity market data, mapped to the app's contract v1 ----------
// The page sends {tickers:[...], gold:true}. Until TRINITY_API_URL is set this answers 501 and the app keeps its snapshot.
// When Trinity shares its API, only toContract() below has to change; the page already checks every number again.
async function market(request, env, cors){
  if (!env.TRINITY_API_URL) return json({ error: 'Trinity API not configured' }, 501, cors);
  let body; try { body = await request.json(); } catch { return json({ error: 'invalid JSON' }, 400, cors); }
  const tickers = (Array.isArray(body.tickers) ? body.tickers : []).filter(t => /^[A-Z0-9.&-]{1,12}$/.test(t)).slice(0, 60);
  if (!tickers.length) return json({ error: 'tickers required' }, 400, cors);
  const url = new URL(env.TRINITY_API_URL);
  url.searchParams.set('symbols', tickers.join(','));
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(url, { headers: { 'Accept': 'application/json', ...(env.TRINITY_API_KEY ? { 'Authorization': 'Bearer ' + env.TRINITY_API_KEY } : {}) }, signal: ctl.signal });
    if (!r.ok) return json({ error: 'Trinity API ' + r.status }, 502, cors);
    return json(toContract(await r.json(), tickers), 200, { ...cors, 'Cache-Control': 'max-age=30' });
  } catch (e) {
    return json({ error: e.name === 'AbortError' ? 'Trinity API timeout' : 'Trinity API unreachable' }, 504, cors);
  } finally { clearTimeout(tm); }
}
// Map Trinity's response to contract v1. The field names on the right are placeholders until the real format is known.
function toContract(raw, tickers){
  const quotes = {};
  for (const q of (raw.data || raw.quotes || [])) {
    const t = String(q.symbol || q.ticker || '').toUpperCase();
    if (!tickers.includes(t)) continue;
    quotes[t] = { last: +q.last, change: +q.change, changePct: +q.percentChange, value: q.totalValue != null ? +q.totalValue / 1e6 : undefined, pe: q.pe != null ? +q.pe : undefined, dy: q.dividendYield != null ? +q.dividendYield : undefined };
  }
  return { v: 1, source: 'Trinity', asof: raw.asOf || raw.timestamp || new Date().toISOString(), quotes };
}
