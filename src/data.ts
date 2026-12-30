import type { Garment, Place } from './shared/model';
import { palette } from './shared/model';
export * from './shared/model';

/** Kirish ekranlaridagi rasm uchun; foydalanuvchi shkafiga qo‘shilmaydi. */
const s = (id: string, kind: Garment['kind'], ci: number): Garment => ({ id, name: '', kind, color: palette[ci][1], colorName: palette[ci][0], warmth: 3, styles: [] });
export const artwork = [s('palto', 'palto', 6), s('sviter', 'sviter', 2), s('koylak', 'koylak', 4), s('shim', 'shim', 3), s('botinka', 'botinka', 5), s('sharf', 'sharf', 8)];

const p = (name: string, region: string, lat: number, lon: number): Place => ({ name, region, lat, lon });
/** O‘zbekcha nomi bilan darhol topiladigan joylar. Qolganlari serverdan qidiriladi. */
export const cities: Place[] = [
  p('Toshkent', 'Poytaxt', 41.311, 69.28), p('Samarqand', 'Samarqand viloyati', 39.654, 66.976), p('Buxoro', 'Buxoro viloyati', 39.775, 64.429),
  p('Xiva', 'Xorazm viloyati', 41.378, 60.364), p('Urganch', 'Xorazm viloyati', 41.55, 60.631), p('Nukus', 'Qoraqalpog‘iston', 42.461, 59.617),
  p('Andijon', 'Andijon viloyati', 40.783, 72.344), p('Farg‘ona', 'Farg‘ona viloyati', 40.386, 71.786), p('Qo‘qon', 'Farg‘ona viloyati', 40.529, 70.943),
  p('Namangan', 'Namangan viloyati', 40.998, 71.673), p('Guliston', 'Sirdaryo viloyati', 40.49, 68.784), p('Jizzax', 'Jizzax viloyati', 40.116, 67.842),
  p('Navoiy', 'Navoiy viloyati', 40.084, 65.379), p('Zarafshon', 'Navoiy viloyati', 41.574, 64.206), p('Qarshi', 'Qashqadaryo viloyati', 38.861, 65.789),
  p('Shahrisabz', 'Qashqadaryo viloyati', 39.058, 66.834), p('Termiz', 'Surxondaryo viloyati', 37.224, 67.278), p('Chirchiq', 'Toshkent viloyati', 41.469, 69.582),
  p('Angren', 'Toshkent viloyati', 41.017, 70.144), p('Olmaliq', 'Toshkent viloyati', 40.845, 69.598), p('Chimyon', 'Toshkent viloyati', 41.548, 70.015),
];
const rad = Math.PI / 180;
export const km = (a: Place, b: Place) => 6371 * 2 * Math.asin(Math.sqrt(Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2));
/** Serverga aniq nuqta emas, taxminan 1 km gacha yaxlitlangan koordinata ketadi. */
export function placeAt(lat: number, lon: number): Place {
  const here: Place = { name: 'Hozirgi joyim', lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 };
  const near = [...cities].sort((a, b) => km(here, a) - km(here, b))[0];
  return km(here, near) < 25 ? { ...here, name: near.name, region: near.region } : here;
}

const wd = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const mon = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const pad = (n: number) => String(n).padStart(2, '0');
export const day = (offset = 0) => { const x = new Date(); x.setDate(x.getDate() + offset); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const local = (iso: string) => new Date(`${iso}T12:00:00`);
export const dayLabel = (iso: string) => iso === day() ? 'Bugun' : iso === day(1) ? 'Ertaga' : iso === day(-1) ? 'Kecha' : wd[local(iso).getDay()];
export const dateLabel = (iso: string) => `${local(iso).getDate()}-${mon[local(iso).getMonth()]}`;
export const deg = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}°`;
export const hh = (h: number) => `${pad(h % 24)}:00`;
