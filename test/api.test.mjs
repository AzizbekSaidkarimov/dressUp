import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import { mocks, state } from './mocks.mjs';

const M = 'http://localhost:4010', A = 'http://localhost:4011', B = 'http://localhost:4012', procs = [];
const start = async (port, extra) => {
  const p = spawn(process.execPath, ['dist-server/index.mjs'], { stdio: 'inherit', env: { ...process.env, PORT: port, PUBLIC_URL: `http://localhost:${port}`, DATABASE_URL: process.env.TEST_DATABASE_URL, APP_SECRET: 'x'.repeat(40), OPEN_METEO_URL: M, GEOCODING_URL: M, GOOGLE_TOKEN_URL: `${M}/token`, GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 's', ANTHROPIC_BASE_URL: M, ANTHROPIC_API_KEY: 'k', ...extra } });
  procs.push(p);
  for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${port}/health`).then(r => r.ok, () => false)) return; await new Promise(r => setTimeout(r, 100)); }
  throw new Error('server ishga tushmadi');
};
before(async () => { await new Promise(r => mocks.listen(4010, r)); await start(4011, { BREVO_API_KEY: 'k', MAIL_FROM: 'a@b.uz', BREVO_URL: `${M}/mail` }); await start(4012, { BREVO_API_KEY: '', MAIL_FROM: '', GEMINI_API_KEY: 'k', GEMINI_URL: M, CLOUDFLARE_ACCOUNT_ID: 'acc', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_URL: M }); });
after(() => { procs.forEach(p => p.kill('SIGKILL')); mocks.close(); });

const call = async (base, method, path, token, body) => { const r = await fetch(`${base}/api${path}`, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) }); return { s: r.status, b: await r.json() }; };
const run = Date.now().toString(36), mail = n => `${n}-${run}@test.uz`, sha = s => createHash('sha256').update(s).digest('hex');
const open = async n => (await call(B, 'POST', '/auth/signup', '', { email: mail(n), password: 'parol12345' })).b.token;
const today = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString('base64');
const g = (kind, warmth, more) => ({ name: kind, kind, color: '#2A2A30', colorName: 'Qora', warmth, styles: ['kundalik'], ...more });
const chimyon = { name: 'Chimyon', lat: 41.548, lon: 70.015 }, toshkent = { name: 'Toshkent', lat: 41.311, lon: 69.28 };
const trip = { from: toshkent, to: chimyon, date: today, hour: 10, purpose: 'sayr', today };

test('email: kod bilan ro‘yxatdan o‘tish, kirish va parolni tiklash', async () => {
  const email = mail('kod'), password = 'parol12345';
  assert.deepEqual((await call(A, 'POST', '/auth/signup', '', { email, password })).b, { needCode: true });
  const code = () => state.mails.at(-1).textContent.match(/\d{6}/)[0], good = code();
  assert.equal((await call(A, 'POST', '/auth/login', '', { email, password })).s, 400, 'tasdiqlanmaguncha hisob yo‘q');
  assert.equal((await call(A, 'POST', '/auth/signup/confirm', '', { email, code: good === '000000' ? '111111' : '000000' })).s, 400);
  const t = (await call(A, 'POST', '/auth/signup/confirm', '', { email, code: good })).b.token;
  assert.equal((await call(A, 'GET', '/state', t)).b.user.email, email);
  assert.equal((await call(A, 'POST', '/auth/signup', '', { email, password })).s, 409);
  assert.equal((await call(A, 'POST', '/auth/login', '', { email, password: 'boshqa123' })).s, 400);
  assert.ok((await call(A, 'POST', '/auth/login', '', { email, password })).b.token);
  await call(A, 'POST', '/auth/reset', '', { email });
  const n = (await call(A, 'POST', '/auth/reset/confirm', '', { email, code: code(), password: 'yangi12345' })).b.token;
  assert.ok(n); assert.equal((await call(A, 'GET', '/state', t)).s, 401, 'eski seans yopiladi');
});
test('kodni taxmin qilib bo‘lmaydi: 6 urinishdan keyin to‘g‘ri kod ham o‘tmaydi', async () => {
  const email = mail('taxmin'); await call(A, 'POST', '/auth/signup', '', { email, password: 'parol12345' });
  const good = state.mails.at(-1).textContent.match(/\d{6}/)[0], bad = good === '000000' ? '111111' : '000000';
  for (let i = 0; i < 6; i++) await call(A, 'POST', '/auth/signup/confirm', '', { email, code: bad });
  assert.equal((await call(A, 'POST', '/auth/signup/confirm', '', { email, code: good })).s, 400);
});

const google = async (base, idToken, redirect = 'dressup://google') => {
  const verifier = sha(Math.random() + ''), r = await fetch(`${base}/api/auth/google/start?${new URLSearchParams({ redirect, challenge: sha(verifier) })}`, { redirect: 'manual' });
  if (r.status !== 302) return { s: r.status };
  const p = new URL(r.headers.get('location')).searchParams;
  state.idToken = { iss: 'https://accounts.google.com', aud: 'cid', exp: Date.now() / 1000 + 60, nonce: p.get('nonce'), email_verified: true, given_name: 'Ali', ...idToken };
  const cb = await fetch(`${base}/api/auth/google/callback?${new URLSearchParams({ state: p.get('state'), code: 'x' })}`, { redirect: 'manual' });
  const back = new URL(cb.headers.get('location'));
  return { s: 302, back, code: back.searchParams.get('code'), verifier };
};
test('Google: yangi hisob, bir martalik kod, begona manzil rad etiladi', async () => {
  const email = mail('google'), r = await google(A, { sub: 'g1' + run, email });
  assert.equal((await call(A, 'POST', '/auth/google/finish', '', { code: r.code, verifier: sha('boshqa') })).s, 400, 'verifier mos emas');
  const r2 = await google(A, { sub: 'g1' + run, email }), t = (await call(A, 'POST', '/auth/google/finish', '', r2)).b.token;
  assert.equal((await call(A, 'GET', '/state', t)).b.user.name, 'Ali');
  assert.equal((await call(A, 'POST', '/auth/google/finish', '', r2)).s, 400, 'kod bir marta ishlaydi');
  for (const u of ['https://yomon.uz/google', 'exp://yomon.uz/--/google', 'exp://192.168.1.2.yomon.uz/google', 'dressup://google.yomon']) assert.equal((await google(A, {}, u)).s, 400, u);
  assert.equal((await google(A, { sub: 'z', email: mail('z') }, 'exp://192.168.1.5:8081/--/google')).s, 302);
  assert.equal((await google(A, { sub: 'y', email, email_verified: false })).back.searchParams.get('error'), 'google');
  assert.equal((await google(A, { sub: 'y', email, aud: 'begona' })).back.searchParams.get('error'), 'google');
});
test('Google egasi tasdiqlanmagan hisobni qaytarib oladi', async () => {
  const old = await open('egallangan'), r = await google(B, { sub: 'g2' + run, email: mail('egallangan') });
  assert.ok((await call(B, 'POST', '/auth/google/finish', '', r)).b.token);
  assert.equal((await call(B, 'GET', '/state', old)).s, 401);
  assert.equal((await call(B, 'POST', '/auth/login', '', { email: mail('egallangan'), password: 'parol12345' })).s, 400);
});

test('rasm: faqat egasi biriktiradi, havola imzolangan, AI faqat rozilik bilan', async () => {
  const t = await open('rasm'), other = await open('begona');
  assert.equal((await call(B, 'POST', '/photos', t, { base64: Buffer.alloc(200, 'a').toString('base64') })).s, 400);
  const p = (await call(B, 'POST', '/photos', t, { base64: jpeg })).b;
  assert.equal((await fetch(p.url)).headers.get('content-type'), 'image/jpeg');
  assert.equal((await fetch(p.url.replace(/s=./, 's=~'))).status, 403);
  assert.equal((await call(B, 'PUT', '/items/garment/a', other, g('kurtka', 4, { photoId: p.id }))).s, 400);
  assert.equal((await call(B, 'POST', `/photos/${p.id}/recognize`, t)).b.garment, null, 'roziliksiz AI chaqirilmaydi');
  await call(B, 'PATCH', '/me', t, { prefs: { aiOk: true } });
  assert.equal((await call(B, 'POST', `/photos/${p.id}/recognize`, t)).b.garment.name, 'Qora charm kurtka');
  assert.equal((await call(B, 'POST', `/photos/${p.id}/recognize`, other, {})).b.garment, null);
  assert.equal((await call(B, 'PUT', '/items/garment/a', t, g('kurtka', 4, { photoId: p.id }))).s, 200);
  assert.ok((await call(B, 'GET', '/state', t)).b.wardrobe[0].photoUrl);
  await call(B, 'DELETE', '/items/garment/a', t); assert.equal((await fetch(p.url)).status, 404, 'kiyim bilan rasm ham o‘chadi');
});
test('tavsiya: qoidalar, AI tanlovi, kesh va yetishmovchilik', async () => {
  const t = await open('tavsiya');
  assert.ok((await call(B, 'POST', '/recommend', t, trip)).b.missing.length >= 4);
  for (const [id, x] of Object.entries({ p: g('palto', 5), k: g('kurtka', 5), yengil: g('kurtka', 2), s: g('sviter', 4), f: g('futbolka', 1), sh: g('shim', 3), shortik: g('shortik', 1), b: g('botinka', 4) })) assert.equal((await call(B, 'PUT', `/items/garment/${id}`, t, x)).s, 200);
  const r = (await call(B, 'POST', '/recommend', t, trip)).b;
  assert.equal(r.by, 'qoida'); assert.equal(r.there.minFeels, -4); assert.equal(r.now.feels, 6);
  for (const o of r.outfits) { assert.ok(!o.items.includes('shortik') && !o.items.includes('yengil')); assert.ok(o.items.includes('s')); }
  await call(B, 'PATCH', '/me', t, { prefs: { aiOk: true } });
  const n = state.ai.length, a = (await call(B, 'POST', '/recommend', t, trip)).b;
  assert.equal(a.by, 'ai'); assert.equal(a.outfits.length, 2, 'ro‘yxatda yo‘q raqam tashlanadi'); assert.match(a.outfits[0].reason, /Palto/);
  await call(B, 'POST', '/recommend', t, trip); assert.equal(state.ai.length, n + 1, 'ikkinchi so‘rov keshdan');
  assert.ok(!JSON.stringify(state.ai.at(-1)).includes('test.uz'), 'email AI’ga ketmaydi');
  assert.equal((await call(B, 'POST', '/recommend', t, { ...trip, date: '2020-01-01' })).s, 400);
});
test('Claude ham ishlaydi, xizmat almashsa rozilik qayta so‘raladi', async () => {
  const email = mail('almash'), t = (await call(B, 'POST', '/auth/signup', '', { email, password: 'parol12345' })).b.token;
  const p = (await call(B, 'POST', '/photos', t, { base64: jpeg })).b;
  await call(B, 'PATCH', '/me', t, { prefs: { aiOk: true } });
  const b = (await call(B, 'GET', '/state', t)).b, a = (await call(A, 'GET', '/state', t)).b;
  assert.deepEqual([b.aiName, b.prefs.aiOk, b.look], ['Google Gemini', true, true]); assert.deepEqual([a.aiName, a.prefs.aiOk, a.look], ['Claude', false, false]);
  assert.equal((await call(A, 'POST', `/photos/${p.id}/recognize`, t)).b.garment, null);
  await call(A, 'PATCH', '/me', t, { prefs: { aiOk: true } });
  assert.equal((await call(A, 'POST', `/photos/${p.id}/recognize`, t)).b.garment.name, 'Qora charm kurtka');
  assert.match(await (await fetch(`${B}/privacy`)).text(), /tekshiruvchilari/); assert.doesNotMatch(await (await fetch(`${A}/privacy`)).text(), /Gemini|Cloudflare/);
});
test('3D rasm: rozilik, namuna rasmlar, kesh, limit va o‘chirish', async () => {
  const t = await open('korinish'), other = await open('korinish2'), ids = ['a', 'b', 'c', 'd', 'e'], real = (await sharp({ create: { width: 900, height: 700, channels: 3, background: '#335' } }).jpeg().toBuffer()).toString('base64');
  for (const [i, k] of ['futbolka', 'sviter', 'kurtka', 'shim', 'botinka'].entries()) { const p = (await call(B, 'POST', '/photos', t, { base64: real })).b; await call(B, 'PUT', `/items/garment/${ids[i]}`, t, g(k, 3, { name: 'MAXFIY NOM', photoId: p.id })); }
  assert.equal((await call(B, 'POST', '/looks', t, { items: ids })).s, 400, 'roziliksiz chizilmaydi');
  await call(B, 'PATCH', '/me', t, { prefs: { aiOk: true } }); await call(B, 'PATCH', '/me', other, { prefs: { aiOk: true } });
  const r = await call(B, 'POST', '/looks', t, { items: ids }), sent = state.looks.at(-1);
  assert.equal(r.s, 200); assert.equal((await fetch(r.b.url)).headers.get('content-type'), 'image/jpeg'); assert.equal((await fetch(r.b.url.replace(/s=./, 's=~'))).status, 403);
  assert.equal(sent.images.length, 4); assert.ok(sent.images.every(m => m.width < 512 && m.height < 512));
  assert.match(sent.prompt, /jacket.*image 1/); assert.match(sent.prompt, /T-shirt, main color #2A2A30\r?\n/); assert.doesNotMatch(sent.prompt, /MAXFIY/);
  const n = state.looks.length; await call(B, 'POST', '/looks', t, { items: [...ids].reverse() }); assert.equal(state.looks.length, n, 'ikkinchi so‘rov keshdan');
  assert.equal((await call(B, 'POST', '/looks', other, { items: ids })).s, 400, 'birovning kiyimi');
  state.lookFull = true; const full = await call(B, 'POST', '/looks', t, { items: ['a', 'd'] }); state.lookFull = false;
  assert.equal(full.s, 429); assert.match(full.b.error, /limiti tugadi/);
  await call(B, 'DELETE', '/items/garment/a', t); assert.equal((await fetch(r.b.url)).status, 404, 'kiyim o‘chsa rasmi ham o‘chadi');
});
test('hisob o‘chirilsa hammasi o‘chadi', async () => {
  const t = await open('ochir'), p = (await call(B, 'POST', '/photos', t, { base64: jpeg })).b;
  assert.equal((await call(B, 'DELETE', '/me', t)).s, 200);
  assert.equal((await call(B, 'GET', '/state', t)).s, 401); assert.equal((await fetch(p.url)).status, 404);
});
test('kirmagan odam hech narsa ola olmaydi', async () => { for (const p of ['/state', '/weather?lat=1&lon=1', '/places?q=aa']) assert.equal((await call(B, 'GET', p)).s, 401); });
