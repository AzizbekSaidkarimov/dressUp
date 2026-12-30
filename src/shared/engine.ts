import { kinds, type Garment, type Kind, type Slot, type Style } from './model';

export type Need = { mid: boolean; outer: number; closedShoes: boolean; extras: Kind[]; summary: string };
/** feels: seziladigan harorat; bias: sovqotadigan odam uchun manfiy, isib ketadigan uchun musbat. */
export function needFor(feels: number, rain: number, bias = 0): Need {
  const t = feels + bias, wet: Kind[] = rain >= 50 ? ['soyabon'] : [];
  if (t > 25) return { mid: false, outer: 0, closedShoes: false, extras: wet, summary: 'bir qatlam yengil kiyim' };
  if (t >= 15) return { mid: false, outer: t < 19 ? 2 : 0, closedShoes: false, extras: wet, summary: t < 19 ? 'bir qatlam va yengil kurtka' : 'bir qatlam' };
  if (t >= 5) return { mid: true, outer: 2, closedShoes: true, extras: wet, summary: 'ikki qatlam va kurtka' };
  if (t >= -5) return { mid: true, outer: 4, closedShoes: true, extras: ['sharf', ...wet], summary: 'uch qatlam va issiq ustki kiyim' };
  return { mid: true, outer: 5, closedShoes: true, extras: ['sharf', 'shapka', ...wet], summary: 'uch qatlam, qalin ustki kiyim va sharf' };
}

const vivid = ['Qizil', 'Sariq', 'Yashil'];
export type Outfit = { key: string; items: Garment[]; score: number };
export type Result = { need: Need; outfits: Outfit[]; missing: string[] };

export function recommend(all: Garment[], w: { feels: number; rain: number }, style: Style, bias = 0, daysAgo: (id: string) => number | undefined = () => undefined, count = 3): Result {
  const need = needFor(w.feels, w.rain, bias), t = w.feels + bias;
  const free = all.filter(x => !x.inWash);
  const of = (s: Slot) => free.filter(x => kinds[x.kind].slot === s);
  const base = of('asos');
  const past = of('past').filter(x => t >= 20 || (x.kind !== 'shortik' && (t >= 5 || x.warmth >= 3)));
  const oyoq = of('oyoq').filter(x => (t >= 0 || x.warmth >= 3) && (w.rain < 50 || x.rainproof || x.kind !== 'krossovka'));
  const orta = need.mid ? of('orta') : [undefined];
  // Issiq kunda qalin palto ham zid: yuqori chegara ham bor.
  const ustki = need.outer ? of('ustki').filter(x => x.warmth >= need.outer && (t < 10 || x.warmth <= 4)) : [undefined];
  const missing: string[] = [];
  if (!base.length) missing.push('futbolka yoki ko‘ylak');
  if (!past.length) missing.push(t >= 20 ? 'pastki kiyim' : 'shim');
  if (!oyoq.length) missing.push(t < 0 ? 'issiq poyabzal' : 'poyabzal');
  if (!orta.length) missing.push('sviter');
  if (!ustki.length) missing.push(need.outer >= 4 ? 'qalin palto yoki kurtka' : 'yengil kurtka');
  if (missing.length) return { need, outfits: [], missing };

  const extras = need.extras.map(k => free.find(x => x.kind === k)).filter((x): x is Garment => !!x);
  const list: Outfit[] = [];
  for (const u of ustki) for (const o of orta) for (const a of base) for (const p of past) for (const s of oyoq) {
    const main = [u, o, a, p, s].filter((x): x is Garment => !!x);
    const bright = main.filter(x => vivid.includes(x.colorName)).length;
    let score = main.reduce((n, x) => n + (x.styles.includes(style) ? 3 : -4) - ((daysAgo(x.id) ?? 9) < 2 ? 2 : 0), 0);
    score -= Math.max(0, bright - 1) * 4;
    if (p.colorName === (u ?? o ?? a).colorName) score -= 1;
    list.push({ key: main.map(x => x.id).join('+'), items: [...main, ...extras], score });
  }
  list.sort((a, b) => b.score - a.score);
  const picked: Outfit[] = [];
  for (const min of [2, 1]) for (const o of list) {
    if (picked.length === count) break;
    const ids = o.key.split('+');
    if (picked.every(p => ids.filter(i => !p.key.split('+').includes(i)).length >= min)) picked.push(o);
  }
  return { need, outfits: picked, missing };
}
