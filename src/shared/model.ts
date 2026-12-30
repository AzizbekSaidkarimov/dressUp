export type Kind = 'futbolka' | 'koylak' | 'sviter' | 'kurtka' | 'palto' | 'shim' | 'shortik' | 'yubka' | 'libos'
  | 'krossovka' | 'botinka' | 'tufli' | 'sharf' | 'shapka' | 'soyabon';
export type Slot = 'asos' | 'orta' | 'ustki' | 'past' | 'oyoq' | 'qoshimcha';
export type Style = 'kundalik' | 'rasmiy' | 'sport';
export type Garment = {
  id: string; name: string; kind: Kind; color: string; colorName: string;
  warmth: 1 | 2 | 3 | 4 | 5; styles: Style[]; rainproof?: boolean; inWash?: boolean; photoId?: string;
  /** Server beradi: imzolangan, vaqtincha havola. */
  photoUrl?: string;
};

export const kinds: Record<Kind, { label: string; slot: Slot }> = {
  futbolka: { label: 'Futbolka', slot: 'asos' }, koylak: { label: 'Ko‘ylak', slot: 'asos' }, libos: { label: 'Libos', slot: 'asos' },
  sviter: { label: 'Sviter', slot: 'orta' }, kurtka: { label: 'Kurtka', slot: 'ustki' }, palto: { label: 'Palto', slot: 'ustki' },
  shim: { label: 'Shim', slot: 'past' }, shortik: { label: 'Shortik', slot: 'past' }, yubka: { label: 'Yubka', slot: 'past' },
  krossovka: { label: 'Krossovka', slot: 'oyoq' }, botinka: { label: 'Botinka', slot: 'oyoq' }, tufli: { label: 'Tufli', slot: 'oyoq' },
  sharf: { label: 'Sharf', slot: 'qoshimcha' }, shapka: { label: 'Shapka', slot: 'qoshimcha' }, soyabon: { label: 'Soyabon', slot: 'qoshimcha' },
};
export const slots: Record<Slot, string> = {
  ustki: 'Ustki kiyim', orta: 'Issiq qatlam', asos: 'Ichki qatlam', past: 'Pastki kiyim', oyoq: 'Poyabzal', qoshimcha: 'Qo‘shimcha',
};
export const warmthLabel = ['', 'Juda yengil', 'Yengil', 'O‘rtacha', 'Issiq', 'Juda issiq'];
export const styleLabel: Record<Style, string> = { kundalik: 'Kundalik', rasmiy: 'Rasmiy', sport: 'Sport' };

export const palette: [string, string][] = [
  ['Qora', '#2A2A30'], ['Oq', '#FAFAF7'], ['Kulrang', '#9A9DA6'], ['To‘q ko‘k', '#27406F'], ['Havorang', '#8DB4DC'],
  ['Jigarrang', '#8A5A3C'], ['Qum rang', '#D3B58C'], ['Yashil', '#4F6B4A'], ['Qizil', '#C73B35'], ['Sariq', '#E7B53C'],
];

export const purposes: { id: string; label: string; style: Style }[] = [
  { id: 'ish', label: 'Ish', style: 'rasmiy' }, { id: 'oqish', label: 'O‘qish', style: 'kundalik' },
  { id: 'toy', label: 'To‘y', style: 'rasmiy' }, { id: 'sayr', label: 'Sayr', style: 'kundalik' },
  { id: 'mehmon', label: 'Mehmon', style: 'kundalik' }, { id: 'sport', label: 'Sport', style: 'sport' },
];
export type Place = { name: string; region?: string; lat: number; lon: number };
/** date: YYYY-MM-DD, joyning o‘z vaqti bo‘yicha. */
export type Trip = { from: Place; to: Place; date: string; hour: number; purpose: string };
export type Felt = 'sovqotdim' | 'qulay' | 'isib ketdim';
export type Worn = { id: string; date: string; items: string[]; place: string; feels: number; purpose: string; felt?: Felt };
export type Prefs = { cut: string; cold: number; notify: boolean; notifyHour: number; aiOk: boolean; locOk: boolean; onboarded: boolean };
export const defaultPrefs: Prefs = { cut: 'Farqi yo‘q', cold: 0, notify: false, notifyHour: 7, aiOk: false, locOk: false, onboarded: false };

export type Hour = { time: string; temp: number; feels: number; wind: number; rain: number };
export type Window = Hour & { minFeels: number };
/** Safar to‘rt soat davom etadi deb olinadi; eng sovuq soat tanlovni belgilaydi. */
export function windowAt(hours: Hour[], date: string, hour: number): Window | null {
  const i = hours.findIndex(h => h.time === `${date}T${String(hour).padStart(2, '0')}:00`);
  if (i < 0) return null;
  const w = hours.slice(i, i + 4);
  return { ...w[0], minFeels: Math.min(...w.map(x => x.feels)), rain: Math.max(...w.map(x => x.rain)) };
}

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** Kiyim necha marta va oxirgi marta qachon kiyilgani tarixdan hisoblanadi. */
export function wear(id: string, history: Worn[], today: string) {
  const days = history.filter(h => h.items.includes(id)).map(h => daysBetween(h.date, today));
  return { worn: days.length, daysAgo: days.length ? Math.min(...days) : undefined };
}
/** Sovuqqa sezgirlik va oxirgi beshta baho haroratni necha darajaga surishini aytadi. */
export function biasOf(cold: number, history: Worn[]) {
  const last = [...history].sort((a, b) => b.date.localeCompare(a.date)).filter(h => h.felt).slice(0, 5);
  const sum = last.reduce((n, h) => n + (h.felt === 'sovqotdim' ? -1 : h.felt === 'isib ketdim' ? 1 : 0), 0);
  return cold * 3 + (last.length ? Math.round((sum / last.length) * 3) : 0);
}
export const aiHint = (name: string, look: boolean) => [
  name && `Kiyim rasmi va kiyimlar ro‘yxati ${name} xizmatiga yuboriladi: rasmdan turini aniqlaydi va to‘plam tanlaydi.`,
  look && 'To‘plamning 3D rasmini Cloudflare xizmati chizadi.',
  name === 'Google Gemini' && 'Google bu ma’lumotdan o‘z mahsulotlarini yaxshilashda foydalanadi va xodimlari ko‘rishi mumkin, shuning uchun odam ko‘ringan rasm qo‘shmang. 18 yoshdan kattalar uchun.',
  'O‘chiq bo‘lsa, kiyimni qo‘lda yozasiz.',
].filter(Boolean).join(' ');
export type Advice = {
  by: 'ai' | 'qoida'; summary: string; needOuter: number; now: Window; there: Window; missing: string[];
  outfits: { items: string[]; reason: string }[];
};
