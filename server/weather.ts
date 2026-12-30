import type { Hour, Place } from '../src/shared/model';
import { Fail } from './auth';
import { env } from './env';

const cache = new Map<string, { till: number; value: Promise<unknown> }>();
function cached<T>(key: string, minutes: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.till > Date.now()) return hit.value as Promise<T>;
  if (cache.size > 2000) cache.clear();
  const value = load();
  cache.set(key, { till: Date.now() + minutes * 60_000, value });
  value.catch(() => cache.delete(key));
  return value;
}
async function get<T>(url: string): Promise<T> {
  const r = await fetch(url, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  if (!r?.ok) { console.error('ob-havo xizmati', r?.status); throw new Fail(502, 'Ob-havo xizmati javob bermadi. Birozdan keyin urinib ko‘ring.'); }
  return r.json() as Promise<T>;
}
type Raw = { hourly: { time: string[]; temperature_2m: number[]; apparent_temperature: number[]; precipitation_probability: (number | null)[]; wind_speed_10m: number[] } };
export function forecast(lat: number, lon: number): Promise<Hour[]> {
  const a = lat.toFixed(2), o = lon.toFixed(2);
  return cached(`f${a},${o}`, 20, async () => {
    const { hourly: h } = await get<Raw>(`${env.meteo}/v1/forecast?latitude=${a}&longitude=${o}&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m&timezone=auto&forecast_days=7`);
    // −0 chiqmasligi uchun 0 qo‘shiladi.
    return h.time.map((time, i) => ({ time, temp: Math.round(h.temperature_2m[i]) + 0, feels: Math.round(h.apparent_temperature[i]) + 0, wind: Math.round(h.wind_speed_10m[i]), rain: h.precipitation_probability[i] ?? 0 }));
  });
}
export const search = (text: string): Promise<Place[]> => cached(`g${text.toLowerCase()}`, 60 * 24, async () => {
  const r = await get<{ results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] }>(`${env.geocode}/v1/search?name=${encodeURIComponent(text)}&count=8&language=en&format=json`);
  return (r.results ?? []).map(x => ({ name: x.name, region: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude }));
});
