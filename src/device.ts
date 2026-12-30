import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { base } from './api';
import { placeAt } from './data';

export const newId = () => Crypto.randomUUID();
const web = Platform.OS === 'web';

/** Rasm(lar) manzilini qaytaradi; bekor qilinsa bo‘sh ro‘yxat. Galereya tizim oynasida ochiladi, ruxsat so‘ralmaydi. */
export async function pickPhotos(from: 'kamera' | 'galereya') {
  if (from === 'kamera' && !web) {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) throw new Error('Kameraga ruxsat berilmagan. Telefon sozlamalaridan yoqing yoki galereyadan tanlang.');
  }
  const r = from === 'kamera' ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10 });
  return (r.assets ?? []).slice(0, 10).map(a => ({ uri: a.uri, wide: a.width > a.height }));
}
/** Uzun tomoni 900 px ga tushiriladi: yuklash tez, bazada joy kam. */
export async function shrink(p: { uri: string; wide: boolean }) {
  const img = await ImageManipulator.manipulate(p.uri).resize(p.wide ? { width: 900 } : { height: 900 }).renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.72, base64: true });
  return (out.base64 ?? '').replace(/^data:[^,]+,/, '');
}
export async function here(ask: boolean) {
  const p = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
  if (!p.granted) return null;
  const at = (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 }).catch(() => null)) ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return placeAt(at.coords.latitude, at.coords.longitude);
}

const KEY = 'dressup-google';
/** Telefonda brauzer oynasi ochiladi va kod qaytadi; vebda sahifaning o‘zi Google’ga o‘tib, /google ga qaytadi. */
export async function googleCode(): Promise<{ code: string; verifier: string } | null> {
  const verifier = Array.from(Crypto.getRandomBytes(32), b => b.toString(16).padStart(2, '0')).join('');
  const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier);
  const redirect = web ? `${window.location.origin}/google` : Linking.createURL('google');
  const url = `${base}/api/auth/google/start?${new URLSearchParams({ redirect, challenge })}`;
  if (web) { sessionStorage.setItem(KEY, verifier); window.location.assign(url); return new Promise(() => {}); }
  const r = await WebBrowser.openAuthSessionAsync(url, redirect);
  if (r.type !== 'success') return null;
  const code = new URL(r.url).searchParams.get('code');
  if (!code) throw new Error('Google orqali kirish tugamadi. Qayta urinib ko‘ring.');
  return { code, verifier };
}
export function webVerifier() { const v = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return v; }
