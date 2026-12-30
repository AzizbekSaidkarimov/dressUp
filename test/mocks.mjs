// Tashqi xizmatlar o‘rnini bosadigan soxta server: Open-Meteo, Google, Brevo, Claude, Gemini, Cloudflare.
import { createServer } from 'node:http';
import sharp from 'sharp';
export const state = { mails: [], ai: [], looks: [], lookFull: false, idToken: {}, temp: -4, rain: 20 };
const seen = { isClothing: true, name: 'Qora charm kurtka', kind: 'kurtka', colorName: 'Qora', warmth: '4', styles: ['kundalik'], rainproof: true };
const picks = { picks: [{ n: 2, reason: 'Palto va sviter sovuq shamoldan saqlaydi.' }, { n: 99, reason: 'yo‘q' }, { n: 1, reason: 'Ranglari tinch va bir-biriga mos.' }] };
const send = (res, v) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(v)); };
export const mocks = createServer((req, res) => {
  const parts = []; req.on('data', x => parts.push(x)).on('end', async () => {
    const raw = Buffer.concat(parts), b = raw.toString();
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/v1/forecast') {
      const time = [], now = new Date(); now.setHours(0, 0, 0, 0);
      for (let i = 0; i < 168; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), i), p = n => String(n).padStart(2, '0'); time.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`); }
      const t = Number(u.searchParams.get('latitude')) > 41.5 ? state.temp : state.temp + 10, f = v => time.map(() => v);
      return send(res, { hourly: { time, temperature_2m: f(t + 2.4), apparent_temperature: f(t), precipitation_probability: f(state.rain), wind_speed_10m: f(12.6) } });
    }
    if (u.pathname === '/v1/search') return send(res, { results: [{ name: 'Istanbul', admin1: 'Istanbul', country: 'Türkiye', latitude: 41.01, longitude: 28.95 }] });
    if (u.pathname === '/token') return send(res, { id_token: `x.${Buffer.from(JSON.stringify(state.idToken)).toString('base64url')}.x` });
    if (u.pathname === '/mail') { state.mails.push(JSON.parse(b)); return send(res, {}); }
    if (u.pathname.startsWith('/client/v4/accounts/acc/ai/run/')) {
      if (state.lookFull) { res.statusCode = 429; return send(res, { success: false, errors: [{ code: 4006, message: 'you have used up your daily free allocation of 10,000 neurons' }] }); }
      const f = await new Response(raw, { headers: { 'content-type': req.headers['content-type'] } }).formData(), images = [];
      for (const [k, v] of f) if (k.startsWith('input_image_')) images.push(await sharp(Buffer.from(await v.arrayBuffer())).metadata());
      state.looks.push({ prompt: f.get('prompt'), width: f.get('width'), images });
      const art = '<svg xmlns="http://www.w3.org/2000/svg" width="864" height="1152"><rect width="864" height="1152" fill="#F1EDF8"/><circle cx="432" cy="180" r="90" fill="#cfc6dd"/><rect x="260" y="290" width="344" height="430" rx="60" fill="#4F6B4A"/><rect x="300" y="720" width="264" height="340" fill="#27406F"/></svg>';
      return send(res, { success: true, result: { image: (await sharp(Buffer.from(art)).png().toBuffer()).toString('base64') } });
    }
    if (u.pathname.endsWith(':generateContent')) {
      const r = JSON.parse(b); state.ai.push(r);
      const out = r.contents[0].parts.length > 1 ? seen : picks;
      return send(res, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'o‘ylash', thought: true }, { text: JSON.stringify(out) }] } }] });
    }
    if (u.pathname === '/v1/messages') {
      const r = JSON.parse(b); state.ai.push(r);
      const out = Array.isArray(r.messages[0].content) ? seen : picks;
      return send(res, { id: 'msg_1', type: 'message', role: 'assistant', model: r.model, content: [{ type: 'text', text: JSON.stringify(out) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
    }
    res.statusCode = 404; res.end();
  });
});
