import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, ApiError, loadToken, onSignedOut, saveToken } from './api';
import { Advice, cities, day, defaultPrefs, Garment, Hour, Place, Prefs, purposes, Trip, windowAt, Worn } from './data';
import { googleCode, here, newId, shrink } from './device';
import { syncReminder } from './notify';

type Plan = Trip & { id: string };
type Saved = { id: string; items: string[] };
type Server = { user: { email: string; name: string }; prefs: Prefs; wardrobe: Garment[]; plans: Plan[]; saved: Saved[]; history: Worn[]; ai: boolean; aiName: string; look: boolean };
type Config = { google: boolean; mail: boolean };
type Shot = { uri: string; wide: boolean };
const empty: Server = { user: { email: '', name: '' }, prefs: defaultPrefs, wardrobe: [], plans: [], saved: [], history: [], ai: false, aiName: '', look: false };
const freshTrip = (): Trip => { const h = new Date().getHours() + 1; return { from: cities[0], to: cities[0], date: day(h > 23 ? 1 : 0), hour: h % 24, purpose: 'sayr' }; };
const CACHE = 'dressup-holat', TRIP = 'dressup-safar';
const message = (e: unknown) => e instanceof Error ? e.message : 'Xatolik yuz berdi.';

function useStoreValue() {
  const [status, setStatus] = useState<'loading' | 'out' | 'in'>('loading');
  const [config, setConfig] = useState<Config | null>(null);
  const [data, setData] = useState<Server>(empty);
  const [toast, setToast] = useState('');
  const [trip, setT] = useState<Trip>(freshTrip);
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [adviceState, setAS] = useState<{ busy: boolean; error: string; offline: boolean }>({ busy: false, error: '', offline: false });
  const [index, setIndex] = useState(0);
  const [swaps, setSwaps] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Garment | null>(null);
  const [queue, setQueue] = useState<Shot[]>([]);
  const [pending, setPending] = useState({ email: '', password: '' });
  const latest = useRef(data);
  const put = useCallback((f: (d: Server) => Server) => { latest.current = f(latest.current); setData(latest.current); void AsyncStorage.setItem(CACHE, JSON.stringify(latest.current)).catch(() => {}); }, []);

  const clear = useCallback(() => {
    void saveToken(null); void AsyncStorage.multiRemove([CACHE, TRIP]); void syncReminder({ notify: false, notifyHour: 7 });
    latest.current = empty; setData(empty); setAdvice(null); setIndex(0); setSwaps({}); setDraft(null); setQueue([]); setT(freshTrip()); setStatus('out');
  }, []);
  const refresh = useCallback(async () => { const s = await api<Server>('GET', '/state'); put(() => s); return s; }, [put]);

  const locate = useCallback(async (ask: boolean) => {
    const p = await here(ask);
    if (p) setT(o => ({ ...o, from: p, to: o.to.name === o.from.name ? p : o.to }));
    return p;
  }, []);
  const enter = useCallback(async (s: Server) => {
    setStatus('in');
    void syncReminder(s.prefs).catch(() => {});
    if (s.prefs.locOk) await locate(false).catch(() => {});
  }, [locate]);

  useEffect(() => {
    onSignedOut(clear);
    void api<Config>('GET', '/auth/config').then(setConfig).catch(() => {});
    void (async () => {
      if (!(await loadToken())) return setStatus('out');
      const [old, oldTrip] = await Promise.all([AsyncStorage.getItem(CACHE), AsyncStorage.getItem(TRIP)]).catch(() => [null, null]);
      if (oldTrip) { const t = JSON.parse(oldTrip) as Trip; if (t.date > day()) setT(t); else setT(f => ({ ...f, from: t.from, to: t.to, purpose: t.purpose })); }
      if (old) { latest.current = JSON.parse(old) as Server; setData(latest.current); setStatus('in'); }
      try { await enter(await refresh()); } catch (e) { if (e instanceof ApiError && e.status === 401) return; if (!old) setStatus('in'); setToast(message(e)); }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Ekran darhol o‘zgaradi; server rad etsa, holat serverdan qayta olinadi. */
  const send = (change: (d: Server) => Server, method: string, path: string, body?: unknown) => {
    put(change);
    return api(method, path, body).then(() => true, async e => { setToast(`Saqlanmadi. ${message(e)}`); await refresh().catch(() => {}); return false; });
  };
  const signIn = async (r: { token: string }) => { await saveToken(r.token); await enter(await refresh()); };

  const seq = useRef(0);
  const { wardrobe, prefs, history } = data;
  const advise = useCallback(async () => {
    const n = ++seq.current;
    setAS({ busy: true, error: '', offline: false });
    try {
      const a = await api<Advice>('POST', '/recommend', { ...trip, today: day() });
      if (n === seq.current) { setAdvice(a); setIndex(0); setSwaps({}); setAS({ busy: false, error: '', offline: false }); }
    } catch (e) { if (n === seq.current) setAS({ busy: false, error: message(e), offline: e instanceof ApiError && e.status === 0 }); }
  }, [trip]);
  // Faqat tavsiyaga ta’sir qiladigan narsalar o‘zgarganda qayta so‘raladi.
  const basis = JSON.stringify([wardrobe.map(g => [g.id, g.kind, g.colorName, g.warmth, g.styles, g.rainproof, g.inWash]), prefs.cold, prefs.aiOk, prefs.cut, history.map(h => h.felt)]);
  const stale = useRef('');
  const need = JSON.stringify([trip, basis, day()]);
  /** Bugun ekrani ko‘ringanda chaqiriladi: boshqa ekranlarda behuda so‘rov ketmaydi. */
  const ensureAdvice = useCallback(() => { if (stale.current !== need) { stale.current = need; void advise(); } }, [need, advise]);

  const outfits = advice?.outfits ?? [], i = Math.min(index, Math.max(0, outfits.length - 1));
  const items = (outfits[i]?.items ?? []).map(id => wardrobe.find(g => g.id === (swaps[id] ?? id))).filter((g): g is Garment => !!g);
  const purpose = purposes.find(p => p.id === trip.purpose)!;

  return {
    status, config, toast, setToast, trip, advice, adviceState, ensureAdvice, advise, index: i, items, purpose, draft, setDraft, queue, setQueue, pending, setPending,
    user: data.user, prefs, wardrobe, plans: data.plans.filter(p => p.date >= day()).sort((a, b) => (a.date + String(a.hour).padStart(2, '0')).localeCompare(b.date + String(b.hour).padStart(2, '0'))), saved: data.saved, history, ai: data.ai, aiName: data.aiName, look: data.look,
    locate, refresh,
    signup: async () => { const r = await api<{ token: string } | { needCode: true }>('POST', '/auth/signup', pending); if ('token' in r) { await signIn(r); return false; } return true; },
    confirm: async (code: string) => signIn(await api('POST', '/auth/signup/confirm', { email: pending.email, code })),
    login: async () => signIn(await api('POST', '/auth/login', pending)),
    sendReset: () => api('POST', '/auth/reset', { email: pending.email }),
    reset: async (code: string) => signIn(await api('POST', '/auth/reset/confirm', { ...pending, code })),
    google: async () => { const g = await googleCode(); if (g) await signIn(await api('POST', '/auth/google/finish', g)); },
    finishGoogle: async (code: string, verifier: string) => signIn(await api('POST', '/auth/google/finish', { code, verifier })),
    signOut: () => { void api('POST', '/auth/logout').catch(() => {}); clear(); },
    deleteAccount: async () => { await api('DELETE', '/me'); clear(); },
    setPrefs: (p: Partial<Prefs>) => void send(d => ({ ...d, prefs: { ...d.prefs, ...p } }), 'PATCH', '/me', { prefs: p }),
    setName: (name: string) => void send(d => ({ ...d, user: { ...d.user, name } }), 'PATCH', '/me', { name }),
    setTrip: (t: Partial<Trip>) => setT(o => { const n = { ...o, ...t }; void AsyncStorage.setItem(TRIP, JSON.stringify(n)).catch(() => {}); return n; }),
    pick: (n: number) => { setIndex(n); setSwaps({}); },
    swap: (from: string, to: string) => setSwaps(o => ({ ...o, [Object.keys(o).find(k => o[k] === from) ?? from]: to })),
    addPlan: () => {
      if (data.plans.some(p => p.to.name === trip.to.name && p.date === trip.date && p.hour === trip.hour)) return;
      const id = newId(); void send(d => ({ ...d, plans: [...d.plans, { ...trip, id }] }), 'PUT', `/items/plan/${id}`, trip);
    },
    removePlan: (id: string) => void send(d => ({ ...d, plans: d.plans.filter(p => p.id !== id) }), 'DELETE', `/items/plan/${id}`),
    toggleSaved: (ids: string[]) => {
      const old = data.saved.find(x => x.items.join() === ids.join()), id = old?.id ?? newId();
      void (old ? send(d => ({ ...d, saved: d.saved.filter(x => x.id !== id) }), 'DELETE', `/items/saved/${id}`) : send(d => ({ ...d, saved: [{ id, items: ids }, ...d.saved] }), 'PUT', `/items/saved/${id}`, { items: ids }));
    },
    upsert: (g: Garment) => { const { id, photoUrl: _, ...body } = g; return send(d => ({ ...d, wardrobe: d.wardrobe.some(x => x.id === id) ? d.wardrobe.map(x => x.id === id ? g : x) : [g, ...d.wardrobe] }), 'PUT', `/items/garment/${id}`, body); },
    remove: (id: string) => void send(d => ({ ...d, wardrobe: d.wardrobe.filter(x => x.id !== id) }), 'DELETE', `/items/garment/${id}`),
    wear: () => {
      if (!advice || !items.length) return '';
      const id = `${trip.date}-${trip.hour}`, w: Worn = { id, date: trip.date, items: items.map(x => x.id), place: trip.to.name, feels: advice.there.minFeels, purpose: purpose.label };
      const { id: _, ...body } = w;
      void send(d => ({ ...d, history: [w, ...d.history.filter(h => h.id !== id)].sort((a, b) => b.date.localeCompare(a.date)) }), 'PUT', `/items/worn/${id}`, body);
      return id;
    },
    drawLook: async (ids: string[]) => (await api<{ url: string }>('POST', '/looks', { items: ids })).url,
    feel: (h: Worn, felt: Worn['felt']) => { const { id, ...body } = { ...h, felt }; void send(d => ({ ...d, history: d.history.map(x => x.id === id ? { ...x, felt } : x) }), 'PUT', `/items/worn/${id}`, body); },
    /** Rasmni kichraytirib yuklaydi va AI yoqilgan bo‘lsa turini so‘raydi. */
    readPhoto: async (shot: Shot): Promise<{ garment: Garment; read: boolean }> => {
      const p = await api<{ id: string; url: string }>('POST', '/photos', { base64: await shrink(shot) });
      const r = prefs.aiOk && data.ai ? await api<{ garment: Omit<Garment, 'id'> | null }>('POST', `/photos/${p.id}/recognize`).catch(() => ({ garment: null })) : { garment: null };
      return { read: !!r.garment, garment: { ...blank(), ...r.garment, photoId: p.id, photoUrl: p.url } };
    },
  };
}
export const blank = (): Garment => ({ id: newId(), name: '', kind: 'futbolka', color: '#FAFAF7', colorName: 'Oq', warmth: 2, styles: ['kundalik'] });

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) { return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>; }
export const useStore = () => useContext(Ctx)!;

const hours = new Map<string, { till: number; value: Hour[] }>();
export function useForecast(p: Place) {
  const key = `${p.lat.toFixed(2)},${p.lon.toFixed(2)}`, hit = hours.get(key);
  const [, tick] = useState(0), [failed, setFailed] = useState('');
  useEffect(() => {
    const h = hours.get(key);
    if (h && h.till > Date.now()) return;
    let live = true;
    api<Hour[]>('GET', `/weather?lat=${p.lat}&lon=${p.lon}`).then(value => { hours.set(key, { till: Date.now() + 15 * 60_000, value }); if (live) tick(n => n + 1); }, () => { if (live) setFailed(key); });
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return { hours: hit?.value ?? null, failed: failed === key && !hit };
}
export const useWindow = (p: Place, date: string, hour: number) => { const { hours: h } = useForecast(p); return h ? windowAt(h, date, hour) : null; };
