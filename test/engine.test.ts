import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recommend } from '../src/shared/engine';
import { type Garment, type Kind, purposes } from '../src/shared/model';

const g = (id: string, kind: Kind, warmth: number, rainproof = false): Garment => ({ id, name: id, kind, color: '#2A2A30', colorName: 'Qora', warmth, styles: ['kundalik', 'rasmiy', 'sport'], rainproof, clean: true } as Garment);
const all = [g('palto', 'palto', 5), g('kurtka', 'kurtka', 5, true), g('yengil', 'kurtka', 2, true), g('sviter', 'sviter', 4), g('futbolka', 'futbolka', 1), g('koylak', 'koylak', 2), g('shim', 'shim', 3), g('shortik', 'shortik', 1), g('botinka', 'botinka', 4, true)];
test('har xil havoda bema’ni to‘plam chiqmaydi', () => {
  let n = 0;
  for (let t = -15; t <= 40; t += 5) for (const rain of [0, 80]) for (const p of purposes) for (const o of recommend(all, { feels: t, rain }, p.style).outfits) {
    const ids = o.items.map(x => x.id), at = `${t}: ${ids}`; n++;
    if (t < 15) assert.ok(!ids.includes('shortik'), at);
    if (t <= 0) assert.ok((ids.includes('palto') || ids.includes('kurtka')) && ids.includes('sviter'), at);
    if (t >= 30) assert.ok(!ids.some(i => ['palto', 'kurtka', 'sviter'].includes(i)), at);
  }
  assert.ok(n > 100, `to‘plamlar: ${n}`);
});
