import sharp from 'sharp';
import { kinds, type Garment, type Kind, type Prefs } from '../src/shared/model';
import { env } from './env';

/** To‘plamning 3D uslubidagi rasmi: Cloudflare Workers AI, FLUX.2 klein. Tekin tarifda limit tugasa xato qaytadi, pul yechilmaydi. */
export const lookOn = !!(env.cfAccount && env.cfToken);
export class LookLimit extends Error {}

const english: Record<Kind, string> = {
  futbolka: 'T-shirt', koylak: 'button-up shirt', libos: 'dress', sviter: 'knitted sweater', kurtka: 'jacket', palto: 'long wool coat', shim: 'trousers', shortik: 'shorts', yubka: 'skirt',
  krossovka: 'sneakers', botinka: 'ankle boots', tufli: 'dress shoes', sharf: 'scarf', shapka: 'knitted hat', soyabon: 'umbrella',
};
// Model ko‘pi bilan 4 ta namuna rasm oladi, shuning uchun avval eng ko‘p ko‘rinadigan kiyimlar.
const order = ['ustki', 'past', 'orta', 'oyoq', 'asos', 'qoshimcha'];
const rank = (g: Garment) => order.indexOf(kinds[g.kind].slot);
const body: Record<string, string> = { Erkakcha: 'male', Ayolcha: 'female' };

/** Foydalanuvchi yozgan nomlar promptga kirmaydi: tur va rang yetarli, begona buyruq ham o‘tmaydi. */
export function describe(items: Garment[], refs: string[], cut: Prefs['cut']) {
  const list = [...items].sort((a, b) => rank(a) - rank(b)).map(g => {
    const n = refs.indexOf(g.id);
    return `- ${english[g.kind]}, main color ${g.color}${n < 0 ? '' : `, reproduce the color, pattern and cut of the garment in image ${n + 1}, ignore any person or background in that image`}`;
  });
  return `Polished 3D render of one complete outfit worn by a smooth, matte, faceless ${body[cut] ? `${body[cut]} ` : ''}mannequin. Full body from head to shoes, standing in a relaxed three-quarter pose, centered with space around it.
The mannequin wears exactly these items, layered naturally with the outer layer open so the layers below are visible:
${list.join('\n')}
Realistic fabric volume, folds and stitching, soft studio lighting, gentle contact shadow, plain seamless background in color #F1EDF8. No text, no logo, no other people, no extra clothes.`;
}
export async function draw(items: Garment[], photos: Map<string, Buffer>, cut: Prefs['cut']): Promise<Buffer> {
  const refs = items.filter(g => g.photoId && photos.has(g.photoId)).sort((a, b) => rank(a) - rank(b)).slice(0, 4);
  const form = new FormData();
  form.append('prompt', describe(items, refs.map(g => g.id), cut));
  form.append('width', '864'); form.append('height', '1152');
  for (const [i, g] of refs.entries()) {
    // Namuna 512x512 dan kichik bo‘lishi shart.
    const small = await sharp(photos.get(g.photoId!)!).resize(496, 496, { fit: 'inside' }).flatten({ background: '#fff' }).jpeg({ quality: 88 }).toBuffer();
    form.append(`input_image_${i}`, new Blob([new Uint8Array(small)], { type: 'image/jpeg' }), `${i}.jpg`);
  }
  const r = await fetch(`${env.cfUrl}/client/v4/accounts/${env.cfAccount}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`, { method: 'POST', signal: AbortSignal.timeout(60_000), headers: { authorization: `Bearer ${env.cfToken}` }, body: form });
  const text = await r.text();
  if (!r.ok) { if (r.status === 429 || /neurons|allocation/i.test(text)) throw new LookLimit(); throw new Error(`Cloudflare ${r.status}: ${text.slice(0, 300)}`); }
  const image = (JSON.parse(text) as { result?: { image?: string } }).result?.image;
  if (!image) throw new Error('Cloudflare rasm qaytarmadi');
  return sharp(Buffer.from(image, 'base64')).jpeg({ quality: 82 }).toBuffer();
}
