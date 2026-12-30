import { createHash, createHmac, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { z } from 'zod';
import { q } from './db';
import { env } from './env';

export type User = { id: string; email: string; name: string; password: string | null; prefs: Record<string, unknown> };
export type Vars = { Variables: { user: User } };
export class Fail extends Error { constructor(public status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 502 | 503, message: string) { super(message); } }

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const sign = (s: string) => createHmac('sha256', env.secret).update(s).digest('base64url');
export const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const hashPw = async (p: string) => { const s = randomBytes(16); return `${s.toString('hex')}:${(await kdf(p, s, 64)).toString('hex')}`; };
const dummy = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
const checkPw = async (p: string, stored: string) => { const [s, h] = stored.split(':'); return same((await kdf(p, Buffer.from(s, 'hex'), 64)).toString('hex'), h); };

const hits = new Map<string, { n: number; till: number }>();
/** Bitta server nusxasi uchun yetarli; bir nechta nusxada umumiy joy kerak bo‘ladi. */
export function limit(key: string, max: number, minutes: number) {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.till < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.till < now) { hits.set(key, { n: 1, till: now + minutes * 60_000 }); return; }
  if (++h.n > max) throw new Fail(429, 'Urinish ko‘payib ketdi. Birozdan keyin qayta urinib ko‘ring.');
}
const ip = (c: Context) => c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? 'local';

export async function session(userId: string) {
  const token = randomBytes(32).toString('base64url');
  await q(`insert into sessions values ($1, $2, now() + interval '180 days')`, [sha(token), userId]);
  return { token };
}
export const bearer = (c: Context) => c.req.header('authorization')?.replace(/^Bearer /, '') ?? '';
export async function userOf(c: Context) {
  const [u] = await q<User>(`select u.id, u.email, u.name, u.password, u.prefs from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.expires_at > now()`, [sha(bearer(c))]);
  if (!u) throw new Fail(401, 'Qaytadan kiring.');
  return u;
}

async function mail(to: string, subject: string, text: string) {
  const r = await fetch(env.mailUrl, {
    method: 'POST', headers: { 'api-key': env.mailKey, 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ sender: { email: env.mailFrom, name: 'DressUp' }, to: [{ email: to }], subject, textContent: text }),
  }).catch(() => null);
  if (!r?.ok) { console.error('xat ketmadi', r?.status); throw new Fail(502, 'Xat yuborib bo‘lmadi. Birozdan keyin urinib ko‘ring.'); }
}
export const mailOn = !!(env.mailKey && env.mailFrom);
async function sendCode(email: string, kind: 'signup' | 'reset', password: string | null) {
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  await q(`insert into codes values ($1, $2, $3, $4, 0, now() + interval '15 minutes')
    on conflict (email, kind) do update set hash = excluded.hash, password = excluded.password, attempts = 0, expires_at = excluded.expires_at`, [email, kind, sign(email + kind + code), password]);
  await mail(email, `DressUp kodi: ${code}`, `Kodingiz: ${code}\n\nKod 15 daqiqa amal qiladi. Uni siz so‘ramagan bo‘lsangiz, bu xatga e’tibor bermang.`);
}
async function takeCode(email: string, kind: 'signup' | 'reset', code: string) {
  const [row] = await q<{ hash: string; password: string | null }>(`update codes set attempts = attempts + 1 where email = $1 and kind = $2 and expires_at > now() and attempts < 6 returning hash, password`, [email, kind]);
  if (!row || !same(row.hash, sign(email + kind + code))) throw new Fail(400, 'Kod noto‘g‘ri yoki eskirgan.');
  await q('delete from codes where email = $1 and kind = $2', [email, kind]);
  return row;
}

const email = z.string().trim().toLowerCase().pipe(z.email()), password = z.string().min(8).max(200), code = z.string().regex(/^\d{6}$/);
const b64 = z.string().regex(/^[0-9a-f]{64}$/);
const body = async <T extends z.ZodType>(c: Context, s: T): Promise<z.infer<T>> => {
  const r = s.safeParse(await c.req.json().catch(() => null));
  if (!r.success) throw new Fail(400, 'Ma’lumot to‘liq emas.');
  return r.data;
};

/** Kirish kodi faqat ilovaning o‘ziga, shu saytga yoki uy tarmog‘idagi Expo Go’ga qaytariladi. */
export function safeRedirect(u: string) {
  if (u === `${env.url}/google` || u === 'dressup://google') return true;
  return /^(exp|http):\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?\/(--\/)?google$/.test(u);
}

export const auth = new Hono();
auth.get('/config', c => c.json({ google: !!(env.googleId && env.googleSecret), mail: mailOn }));

auth.post('/signup', async c => {
  const b = await body(c, z.object({ email, password }));
  limit(`signup:${ip(c)}`, 10, 60); limit(`mail:${b.email}`, 5, 60);
  if ((await q('select 1 from users where email = $1', [b.email])).length) throw new Fail(409, 'Bu email bilan hisob bor. Kirish sahifasidan kiring.');
  const pw = await hashPw(b.password);
  if (mailOn) { await sendCode(b.email, 'signup', pw); return c.json({ needCode: true }); }
  const [u] = await q<User>('insert into users (email, password) values ($1, $2) on conflict do nothing returning id', [b.email, pw]);
  if (!u) throw new Fail(409, 'Bu email bilan hisob bor. Kirish sahifasidan kiring.');
  return c.json(await session(u.id));
});
auth.post('/signup/confirm', async c => {
  const b = await body(c, z.object({ email, code }));
  const row = await takeCode(b.email, 'signup', b.code);
  const [u] = await q<User>('insert into users (email, password) values ($1, $2) on conflict do nothing returning id', [b.email, row.password]);
  if (!u) throw new Fail(409, 'Bu email bilan hisob bor. Kirish sahifasidan kiring.');
  return c.json(await session(u.id));
});
auth.post('/login', async c => {
  const b = await body(c, z.object({ email, password: z.string().max(200) }));
  limit(`login:${ip(c)}`, 40, 15); limit(`login:${b.email}`, 10, 15);
  const [u] = await q<User>('select id, password from users where email = $1', [b.email]);
  const ok = await checkPw(b.password, u?.password ?? dummy);
  if (!u?.password || !ok) throw new Fail(400, 'Email yoki parol noto‘g‘ri. Google bilan ochgan bo‘lsangiz, Google orqali kiring.');
  return c.json(await session(u.id));
});
auth.post('/reset', async c => {
  const b = await body(c, z.object({ email }));
  if (!mailOn) throw new Fail(503, 'Xat yuborish hali yoqilmagan.');
  limit(`reset:${ip(c)}`, 10, 60); limit(`mail:${b.email}`, 5, 60);
  // Hisob bor-yo‘qligi oshkor bo‘lmasin deb javob har doim bir xil.
  if ((await q('select 1 from users where email = $1', [b.email])).length) await sendCode(b.email, 'reset', null);
  return c.json({ ok: true });
});
auth.post('/reset/confirm', async c => {
  const b = await body(c, z.object({ email, code, password }));
  await takeCode(b.email, 'reset', b.code);
  const [u] = await q<User>('update users set password = $2 where email = $1 returning id', [b.email, await hashPw(b.password)]);
  if (!u) throw new Fail(400, 'Kod noto‘g‘ri yoki eskirgan.');
  await q('delete from sessions where user_id = $1', [u.id]);
  return c.json(await session(u.id));
});
auth.post('/logout', async c => { await q('delete from sessions where hash = $1', [sha(bearer(c))]); return c.json({ ok: true }); });

const callback = `${env.url}/api/auth/google/callback`;
auth.get('/google/start', c => {
  const redirect = c.req.query('redirect') ?? '', challenge = c.req.query('challenge') ?? '';
  if (!env.googleId || !safeRedirect(redirect) || !b64.safeParse(challenge).success) return c.text('Google orqali kirish sozlanmagan.', 400);
  const payload = Buffer.from(JSON.stringify({ redirect, challenge, nonce: randomUUID(), exp: Date.now() + 600_000 })).toString('base64url');
  const p = new URLSearchParams({ client_id: env.googleId, redirect_uri: callback, response_type: 'code', scope: 'openid email profile', prompt: 'select_account', state: `${payload}.${sign(payload)}`, nonce: sha(payload) });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`);
});
auth.get('/google/callback', async c => {
  const [payload = '', mac = ''] = (c.req.query('state') ?? '').split('.');
  if (!same(mac, sign(payload))) return c.text('So‘rov yaroqsiz. Ilovadan qayta kiring.', 400);
  const st = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { redirect: string; challenge: string; exp: number };
  const back = (p: Record<string, string>) => c.redirect(`${st.redirect}?${new URLSearchParams(p)}`);
  const gcode = c.req.query('code');
  if (!gcode || st.exp < Date.now()) return back({ error: 'bekor' });
  const r = await fetch(env.googleToken, {
    method: 'POST', signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ code: gcode, client_id: env.googleId, client_secret: env.googleSecret, redirect_uri: callback, grant_type: 'authorization_code' }),
  }).catch(() => null);
  if (!r?.ok) { console.error('google token', r?.status); return back({ error: 'google' }); }
  // Token to‘g‘ridan-to‘g‘ri Google’dan TLS orqali olindi, shuning uchun imzo emas, maydonlar tekshiriladi.
  const t = JSON.parse(Buffer.from(((await r.json()) as { id_token: string }).id_token.split('.')[1], 'base64url').toString()) as { iss: string; aud: string; exp: number; nonce: string; sub: string; email: string; email_verified: boolean; given_name?: string; name?: string };
  if (!['https://accounts.google.com', 'accounts.google.com'].includes(t.iss) || t.aud !== env.googleId || t.exp * 1000 < Date.now() || t.nonce !== sha(payload) || !t.email_verified) return back({ error: 'google' });
  const mailAddr = t.email.toLowerCase();
  let [u] = await q<User & { google_sub: string | null }>('select id, google_sub from users where google_sub = $1', [t.sub]);
  if (!u) {
    [u] = await q('select id, google_sub from users where email = $1', [mailAddr]);
    if (u?.google_sub) return back({ error: 'google' });
    if (u) {
      // Xat bilan tasdiqlanmagan hisobni begona odam ochgan bo‘lishi mumkin: email egasi Google orqali kirsa, eski parol va seanslar bekor qilinadi.
      await q('update users set google_sub = $2, password = case when $3 then password end where id = $1', [u.id, t.sub, mailOn]);
      if (!mailOn) await q('delete from sessions where user_id = $1', [u.id]);
    } else [u] = await q('insert into users (email, name, google_sub) values ($1, $2, $3) returning id, google_sub', [mailAddr, (t.given_name ?? t.name ?? '').slice(0, 60), t.sub]);
  }
  const once = randomBytes(32).toString('base64url');
  await q(`insert into logins values ($1, $2, $3, now() + interval '3 minutes')`, [sha(once), u.id, st.challenge]);
  return back({ code: once });
});
auth.post('/google/finish', async c => {
  const b = await body(c, z.object({ code: z.string().max(100), verifier: b64 }));
  const [row] = await q<{ user_id: string }>('delete from logins where hash = $1 and challenge = $2 and expires_at > now() returning user_id', [sha(b.code), sha(b.verifier)]);
  if (!row) throw new Fail(400, 'Google orqali kirish tugamadi. Qayta urinib ko‘ring.');
  return c.json(await session(row.user_id));
});
