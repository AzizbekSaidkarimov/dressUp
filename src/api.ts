import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';
/** Vebda sayt va server bitta manzilda. Telefonda manzil yig‘ish paytida beriladi, ishlab chiqishda esa kompyuter manzili olinadi. */
export const base = process.env.EXPO_PUBLIC_API_URL || (web ? (__DEV__ ? 'http://localhost:3000' : '') : `http://${Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost'}:3000`);

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
let token: string | null = null, onOut = () => {};
export const onSignedOut = (f: () => void) => { onOut = f; };
export async function loadToken() {
  token = web ? localStorage.getItem('dressup-token') : await SecureStore.getItemAsync('token').catch(() => null);
  return !!token;
}
export async function saveToken(t: string | null) {
  token = t;
  if (web) { if (t) localStorage.setItem('dressup-token', t); else localStorage.removeItem('dressup-token'); }
  else if (t) await SecureStore.setItemAsync('token', t); else await SecureStore.deleteItemAsync('token');
}
/** status 0: internet yoki server yo‘q. Bepul server uxlab qolgan bo‘lsa uyg‘onishi bir daqiqacha oladi. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 75_000), used = token;
  let r: Response, data: unknown;
  try {
    r = await fetch(`${base}/api${path}`, { method, signal: stop.signal, headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    data = await r.json();
  } catch { throw new ApiError(0, 'Internet yoki server bilan aloqa yo‘q.'); } finally { clearTimeout(timer); }
  if (!r.ok) {
    if (r.status === 401 && used && used === token) onOut();
    throw new ApiError(r.status, (data as { error?: string }).error ?? 'Xatolik yuz berdi.');
  }
  return data as T;
}
