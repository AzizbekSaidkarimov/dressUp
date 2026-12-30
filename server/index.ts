import { readFile } from 'node:fs/promises';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { recommend } from '../src/shared/engine';
import { biasOf, defaultPrefs, kinds, purposes, wear, windowAt, type Advice, type Garment, type Prefs, type Worn } from '../src/shared/model';
import { aiModel, aiName, aiOn, choose, recognize, spend } from './ai';
import { auth, Fail, limit, same, sha, sign, userOf, type Vars } from './auth';
import { migrate, pool, q } from './db';
import { env } from './env';
import { draw, lookOn, LookLimit } from './look';
import { privacy } from './privacy';
import { forecast, search } from './weather';

const app = new Hono<Vars>();
app.onError((e, c) => {
  if (e instanceof Fail) return c.json({ error: e.message }, e.status);
  console.error(e);
  return c.json({ error: 'Serverda xatolik. Birozdan keyin urinib ko‘ring.' }, 500);
});
app.use('*', async (c, next) => { await next(); c.header('x-content-type-options', 'nosniff'); c.header('referrer-policy', 'no-referrer'); c.header('x-frame-options', 'DENY'); });
app.get('/health', async c => { await q('select 1'); return c.json({ ok: true }); });
app.get('/privacy', c => c.html(privacy(aiName, lookOn)));

const api = new Hono<Vars>();
api.use('*', cors()); // Kirish cookie emas, sarlavhadagi token bilan, shuning uchun boshqa manzildan so‘rov xavfsiz.
api.use('*', bodyLimit({ maxSize: 3_000_000, onError: c => c.json({ error: 'Rasm juda katta.' }, 413) }));
api.route('/auth', auth);

const week = 7 * 864e5;
const signed = (path: 'photos' | 'looks') => (id: string) => { const e = (Math.floor(Date.now() / week) + 2) * week; return `${env.url}/api/${path}/${id}?e=${e}&s=${sign(`${id}.${e}`)}`; };
const photoUrl = signed('photos'), lookUrl = signed('looks');
for (const [path, sql] of [['/photos/:id', 'select mime, data from photos where id = $1'], ['/looks/:id', `select 'image/jpeg' mime, data from looks where id = $1`]]) api.get(path, async c => {
  const id = c.req.param('id') ?? '', e = c.req.query('e') ?? '';
  if (!same(c.req.query('s') ?? '', sign(`${id}.${e}`)) || Number(e) < Date.now()) throw new Fail(403, 'Havola eskirgan.');
  const [p] = await q<{ mime: string; data: Buffer }>(sql, [id]);
  if (!p) throw new Fail(404, 'Rasm topilmadi.');
  return c.body(new Uint8Array(p.data), 200, { 'content-type': p.mime, 'cache-control': 'private, max-age=604800, immutable', 'cross-origin-resource-policy': 'cross-origin' });
});

api.use('*', async (c, next) => { c.set('user', await userOf(c)); await next(); });

const uid = z.string().regex(/^[\w-]{1,64}$/), date = z.string().regex(/^\d{4}-\d\d-\d\d$/), hour = z.number().int().min(0).max(23);
const place = z.object({ name: z.string().min(1).max(100), region: z.string().max(150).optional(), lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) });
const purpose = z.string().refine(p => purposes.some(x => x.id === p));
const trip = z.object({ from: place, to: place, date, hour, purpose });
const shapes = {
  garment: z.object({
    name: z.string().trim().min(1).max(60), kind: z.enum(Object.keys(kinds) as [Garment['kind'], ...Garment['kind'][]]), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), colorName: z.string().max(30),
    warmth: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]), styles: z.array(z.enum(['kundalik', 'rasmiy', 'sport'])).min(1).max(3),
    rainproof: z.boolean().optional(), inWash: z.boolean().optional(), photoId: z.uuid().optional(),
  }),
  plan: trip,
  saved: z.object({ items: z.array(uid).min(1).max(12) }),
  worn: z.object({ date, items: z.array(uid).min(1).max(12), place: z.string().max(100), feels: z.number(), purpose: z.string().max(40), felt: z.enum(['sovqotdim', 'qulay', 'isib ketdim']).optional() }),
};
type ItemKind = keyof typeof shapes;
const prefs = z.object({ cut: z.string().max(20), cold: z.union([z.literal(-1), z.literal(0), z.literal(1)]), notify: z.boolean(), notifyHour: hour, aiOk: z.boolean(), locOk: z.boolean(), onboarded: z.boolean() }).partial();
const parse = <T extends z.ZodType>(s: T, v: unknown): z.infer<T> => { const r = s.safeParse(v); if (!r.success) throw new Fail(400, 'Ma’lumot to‘liq emas.'); return r.data; };
const json = (c: { req: { json: () => Promise<unknown> } }) => c.req.json().catch(() => null);

type Row = { kind: ItemKind; id: string; data: Record<string, unknown> };
const load = (userId: string) => q<Row>('select kind, id, data from items where user_id = $1 order by created_at desc', [userId]);
const of = <T>(rows: Row[], k: ItemKind) => rows.filter(r => r.kind === k).map(r => ({ id: r.id, ...r.data }) as T);
const withPhoto = (g: Garment): Garment => g.photoId ? { ...g, photoUrl: photoUrl(g.photoId) } : g;

/** Rozilik aynan qaysi xizmatlarga berilgani bilan saqlanadi: xizmat almashsa, foydalanuvchidan qayta so‘raladi. */
const services = [aiName, lookOn && 'Cloudflare'].filter(Boolean).join('+');
const consent = (u: { prefs: object }) => { const p = u.prefs as Partial<Prefs> & { aiFor?: string }; return !!services && !!p.aiOk && p.aiFor === services; };

api.get('/state', async c => {
  const u = c.get('user'), rows = await load(u.id);
  return c.json({
    user: { email: u.email, name: u.name }, prefs: { ...defaultPrefs, ...u.prefs, aiOk: consent(u) }, wardrobe: of<Garment>(rows, 'garment').map(withPhoto),
    plans: of(rows, 'plan'), saved: of(rows, 'saved'), history: of<Worn>(rows, 'worn').sort((a, b) => b.date.localeCompare(a.date)), ai: aiOn, aiName, look: lookOn,
  });
});
api.patch('/me', async c => {
  const b = parse(z.object({ name: z.string().trim().max(60).optional(), prefs: prefs.optional() }), await json(c));
  await q('update users set name = coalesce($2, name), prefs = prefs || $3 where id = $1', [c.get('user').id, b.name ?? null, JSON.stringify({ ...b.prefs, ...(b.prefs?.aiOk && { aiFor: services }) })]);
  return c.json({ ok: true });
});
api.delete('/me', async c => { await q('delete from users where id = $1', [c.get('user').id]); return c.json({ ok: true }); });

api.put('/items/:kind/:id', async c => {
  const u = c.get('user'), kind = c.req.param('kind') as ItemKind, id = parse(uid, c.req.param('id'));
  if (!Object.hasOwn(shapes, kind)) throw new Fail(404, 'Topilmadi.');
  const data = parse(shapes[kind] as z.ZodType<Record<string, unknown>>, await json(c));
  if (kind === 'garment' && data.photoId && !(await q('select 1 from photos where id = $1 and user_id = $2', [data.photoId, u.id])).length) throw new Fail(400, 'Rasm topilmadi.');
  const [{ n }] = await q<{ n: number }>('select count(*)::int n from items where user_id = $1 and kind = $2 and id <> $3', [u.id, kind, id]);
  if (n >= 500) throw new Fail(400, 'Bu bo‘lim to‘lgan: ko‘pi bilan 500 ta yozuv.');
  await q('insert into items (user_id, kind, id, data) values ($1, $2, $3, $4) on conflict (user_id, kind, id) do update set data = excluded.data', [u.id, kind, id, JSON.stringify(data)]);
  return c.json({ ok: true });
});
api.delete('/items/:kind/:id', async c => {
  const [r] = await q<{ data: { photoId?: string } }>('delete from items where user_id = $1 and kind = $2 and id = $3 returning data', [c.get('user').id, c.req.param('kind'), c.req.param('id')]);
  await q('delete from looks where user_id = $1 and $2 = any(items)', [c.get('user').id, c.req.param('id')]);
  if (r?.data.photoId) await q('delete from photos where id = $1 and user_id = $2', [r.data.photoId, c.get('user').id]);
  return c.json({ ok: true });
});

const sniff = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png' : b.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
api.post('/photos', async c => {
  const u = c.get('user'), b = parse(z.object({ base64: z.string().min(100) }), await json(c));
  limit(`photo:${u.id}`, 120, 60);
  const data = Buffer.from(b.base64, 'base64'), mime = sniff(data);
  if (!mime) throw new Fail(400, 'Bu fayl rasm emas.');
  // Saqlanmay qolgan rasmlar bir kundan keyin tozalanadi.
  await q(`delete from photos p where user_id = $1 and created_at < now() - interval '1 day' and not exists (select 1 from items i where i.user_id = $1 and i.kind = 'garment' and i.data->>'photoId' = p.id::text)`, [u.id]);
  const [{ n }] = await q<{ n: number }>('select count(*)::int n from photos where user_id = $1', [u.id]);
  if (n >= 300) throw new Fail(400, 'Ko‘pi bilan 300 ta rasm saqlanadi.');
  const [p] = await q<{ id: string }>('insert into photos (user_id, mime, data) values ($1, $2, $3) returning id', [u.id, mime, data]);
  return c.json({ id: p.id, url: photoUrl(p.id) });
});
api.post('/photos/:id/recognize', async c => {
  const u = c.get('user');
  if (!consent(u) || !aiOn) return c.json({ garment: null });
  const [p] = await q<{ mime: string; data: Buffer }>('select mime, data from photos where id = $1 and user_id = $2', [parse(z.uuid(), c.req.param('id')), u.id]);
  if (!p) throw new Fail(404, 'Rasm topilmadi.');
  if (!(await spend(u.id, 'rasm', 60))) return c.json({ garment: null });
  return c.json({ garment: await recognize(p.data, p.mime).catch(e => { console.error('AI rasm:', e.message); return null; }) });
});

const num = (v: string | undefined, max: number) => { const n = Number(v); if (!v || !Number.isFinite(n) || Math.abs(n) > max) throw new Fail(400, 'Joy noto‘g‘ri.'); return n; };
api.get('/weather', async c => { limit(`w:${c.get('user').id}`, 300, 60); return c.json(await forecast(num(c.req.query('lat'), 90), num(c.req.query('lon'), 180))); });
api.get('/places', async c => {
  const t = (c.req.query('q') ?? '').trim().slice(0, 80);
  limit(`g:${c.get('user').id}`, 200, 60);
  return c.json(t.length < 2 ? [] : await search(t));
});

api.post('/recommend', async c => {
  const u = c.get('user'), t = parse(trip.extend({ today: date }), await json(c)), pr = { ...defaultPrefs, ...u.prefs } as Prefs;
  const [rows, a, b] = await Promise.all([load(u.id), forecast(t.from.lat, t.from.lon), forecast(t.to.lat, t.to.lon)]);
  const now = windowAt(a, t.date, t.hour), there = windowAt(b, t.date, t.hour);
  if (!now || !there) throw new Fail(400, 'Prognoz faqat bugundan boshlab 7 kunga bor. Safar sanasini o‘zgartiring.');
  const all = of<Garment>(rows, 'garment'), history = of<Worn>(rows, 'worn'), pur = purposes.find(p => p.id === t.purpose)!;
  // Bugun kiyilgan to‘plam o‘zini o‘zi pastga surmasin deb faqat oldingi kunlar hisobga olinadi.
  const past = history.filter(h => h.date < t.today);
  const r = recommend(all, { feels: there.minFeels, rain: there.rain }, pur.style, biasOf(pr.cold, history), id => wear(id, past, t.today).daysAgo, 8);
  const base = { summary: r.need.summary, needOuter: r.need.outer, now, there, missing: r.missing };
  const plain = (): Advice => ({ ...base, by: 'qoida', outfits: r.outfits.slice(0, 3).map(o => ({ items: o.items.map(x => x.id), reason: `${deg(there.minFeels)} dek seziladi, shuning uchun ${r.need.summary} tanlandi.` })) });
  if (!aiOn || !consent(u) || r.outfits.length < 2) return c.json(plain());
  const ctx = { place: t.to.name, feels: there.minFeels, rain: there.rain, wind: there.wind, hour: t.hour, purpose: pur.label, cut: pr.cut };
  const key = sha(JSON.stringify([aiModel, ctx, r.outfits.map(o => o.items)]));
  const [hit] = await q<{ value: Advice['outfits'] }>('select value from ai_cache where user_id = $1 and key = $2', [u.id, key]);
  if (hit) return c.json({ ...base, by: 'ai', outfits: hit.value } satisfies Advice);
  if (!(await spend(u.id, 'tavsiya', 40))) return c.json(plain());
  const picks = await choose(r.outfits, ctx).catch(e => { console.error('AI tavsiya:', e.message); return null; });
  if (!picks) return c.json(plain());
  const outfits = picks.map(p => ({ items: p.outfit.items.map(x => x.id), reason: p.reason }));
  await q(`delete from ai_cache where user_id = $1 and created_at < now() - interval '8 days'`, [u.id]);
  await q('insert into ai_cache (user_id, key, value) values ($1, $2, $3) on conflict do nothing', [u.id, key, JSON.stringify(outfits)]);
  return c.json({ ...base, by: 'ai', outfits } satisfies Advice);
});
api.post('/looks', async c => {
  const u = c.get('user'), { items: ids } = parse(z.object({ items: z.array(uid).min(1).max(12) }), await json(c));
  if (!lookOn) throw new Fail(400, 'Rasm yaratish hali ulanmagan.');
  if (!consent(u)) throw new Fail(400, 'Avval AI yordamini yoqing.');
  const cut = ({ ...defaultPrefs, ...u.prefs } as Prefs).cut, all = of<Garment>(await load(u.id), 'garment');
  const items = ids.map(id => all.find(g => g.id === id)).filter(g => !!g);
  if (items.length !== ids.length) throw new Fail(400, 'Bu to‘plamdagi kiyim shkafda yo‘q.');
  const key = sha(JSON.stringify([1, cut, items.map(g => [g.id, g.kind, g.color, g.photoId]).sort()]));
  const [hit] = await q<{ id: string }>('select id from looks where user_id = $1 and key = $2', [u.id, key]);
  if (hit) return c.json({ url: lookUrl(hit.id) });
  if (!(await spend(u.id, 'korinish', 10))) throw new Fail(429, 'Kuniga 10 tagacha rasm yaratiladi. Ertaga yana urinib ko‘ring.');
  const photos = await q<{ id: string; data: Buffer }>('select id, data from photos where user_id = $1 and id = any($2::uuid[])', [u.id, items.flatMap(g => g.photoId ?? [])]);
  const data = await draw(items, new Map(photos.map(p => [p.id, p.data])), cut).catch(e => {
    if (e instanceof LookLimit) throw new Fail(429, 'Bugungi tekin rasm limiti tugadi. Ertaga yana urinib ko‘ring.');
    console.error('3D rasm:', e.message); throw new Fail(400, 'Rasm chiqmadi. Birozdan keyin yana urinib ko‘ring.');
  });
  const [l] = await q<{ id: string }>('insert into looks (user_id, key, items, data) values ($1, $2, $3, $4) on conflict (user_id, key) do update set data = excluded.data returning id', [u.id, key, ids, data]);
  await q('delete from looks where user_id = $1 and id not in (select id from looks where user_id = $1 order by created_at desc limit 40)', [u.id]);
  return c.json({ url: lookUrl(l.id) });
});
const deg = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}°`;
api.notFound(c => c.json({ error: 'Topilmadi.' }, 404));
app.route('/api', api);

app.use('/_expo/*', async (c, next) => { await next(); if (c.res.ok) c.header('cache-control', 'public, max-age=31536000, immutable'); });
app.use('*', serveStatic({ root: './dist' }));
app.get('*', async c => c.html(await readFile('./dist/index.html', 'utf8').catch(() => 'Veb nusxa yig‘ilmagan: npm run build'), 200, { 'cache-control': 'no-cache' }));

await migrate();
const sweep: NodeJS.Timeout = setInterval(() => void q('delete from sessions where expires_at < now()').then(() => q('delete from codes where expires_at < now()')).then(() => q('delete from logins where expires_at < now()')).catch(() => {}), 6 * 3600_000) as never;
sweep.unref();
const server = serve({ fetch: app.fetch, port: env.port }, i => console.log(`DressUp: ${env.url} (port ${i.port}), AI ${aiOn ? aiModel : 'o‘chiq'}, 3D rasm ${lookOn ? 'yoniq' : 'o‘chiq'}`));
process.on('SIGTERM', () => server.close(() => void pool.end().then(() => process.exit(0))));
