import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { base } from '../api';
import { aiHint, artwork } from '../data';
import { webVerifier } from '../device';
import { Cloth, FlatLay, Logo } from '../garment';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c } from '../theme';
import { canNotify, syncReminder } from '../notify';
import { Btn, Chips, Field, Group, Link, Screen, T, Toggle } from '../ui';

export const openPrivacy = () => Platform.OS === 'web' ? window.open('/privacy') : WebBrowser.openBrowserAsync(`${base}/privacy`);

export function Xush() {
  const nav = useNav();
  return (
    <Screen dark footer={<><Btn k="coral" onPress={() => nav.go('royxat')}>Ro‘yxatdan o‘tish</Btn><Btn k="panel" onPress={() => nav.go('kirish')}>Hisobim bor</Btn></>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo size={46} /><T v="h2" color={c.white}>DressUp</T></View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><FlatLay items={artwork} w={318} /></View>
      <View style={{ gap: 10 }}>
        <T v="h1" color={c.white}>Ob-havoga mos kiyim, o‘z shkafingizdan</T>
        <T color={c.subDark}>Qayerga borishingizni ayting. DressUp u yerdagi havoga qarab to‘plam tanlaydi.</T>
      </View>
    </Screen>
  );
}
const G = () => <Svg width={21} height={21} viewBox="0 0 48 48" aria-hidden><Path fill="#EA4335" d="M24 9.500c3.500 0 6.700 1.200 9.200 3.600l6.800-6.800C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500Z" /><Path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.500Z" /><Path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600Z" /><Path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48Z" /></Svg>;
/** Xatoni ekranda ko‘rsatadi va tugma ikki marta bosilishining oldini oladi. */
function useBusy() {
  const [busy, setBusy] = useState(''), [err, setErr] = useState('');
  const run = async (name: string, f: () => Promise<unknown>) => { setBusy(name); setErr(''); try { await f(); } catch (e) { setErr(e instanceof Error ? e.message : 'Xatolik yuz berdi.'); } finally { setBusy(''); } };
  return { busy, err, setErr, run };
}
const Err = ({ children }: { children: string }) => children ? <View accessibilityRole="alert" style={{ backgroundColor: c.coralSoft, borderRadius: 14, padding: 14 }}><T v="s" color={c.coralText}>{children}</T></View> : null;
function Google({ busy, run }: Pick<ReturnType<typeof useBusy>, 'busy' | 'run'>) {
  const s = useStore();
  if (s.config && !s.config.google) return null;
  return <><Pressable accessibilityRole="button" disabled={!!busy} onPress={() => run('google', s.google)} style={({ pressed }) => ({ minHeight: 54, borderRadius: 16, borderWidth: 2, borderColor: c.line, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed || busy ? .6 : 1 })}>{busy === 'google' ? <ActivityIndicator color={c.ink} /> : <G />}<T v="b">Google orqali davom etish</T></Pressable>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /><T v="s" color={c.sub}>yoki email bilan</T><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /></View></>;
}
const mail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());
const Email = ({ error }: { error?: string }) => { const { pending, setPending } = useStore(); return <Field label="Email" value={pending.email} onChangeText={email => setPending(p => ({ ...p, email }))} inputMode="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" placeholder="ism@gmail.com" error={error} />; };
const Pass = ({ label = 'Parol', fresh, error, onEnter }: { label?: string; fresh?: boolean; error?: string; onEnter?: () => void }) => { const { pending, setPending } = useStore(); return <Field label={label} value={pending.password} onChangeText={password => setPending(p => ({ ...p, password }))} secureTextEntry autoCapitalize="none" autoComplete={fresh ? 'new-password' : 'current-password'} hint={fresh ? 'Kamida 8 ta belgi' : undefined} error={error} onSubmitEditing={onEnter} />; };
const badMail = 'Emailni to‘liq yozing, masalan ism@gmail.com', badPass = 'Parol kamida 8 ta belgidan iborat bo‘lsin';

export function Royxat() {
  const nav = useNav(), s = useStore(), { busy, err, run } = useBusy(), [tried, setTried] = useState(false), p = s.pending;
  const go = () => { setTried(true); if (mail(p.email) && p.password.length >= 8) void run('email', async () => { if (await s.signup()) nav.go('kod'); }); };
  return (
    <Screen back title="Hisob oching" footer={<><Btn busy={busy === 'email'} disabled={!!busy} onPress={go}>Davom etish</Btn><Link onPress={() => nav.go('kirish')}>Hisobim bor, kirish</Link></>}>
      <Google busy={busy} run={run} /><Err>{err}</Err>
      <Email error={tried && !mail(p.email) ? badMail : undefined} /><Pass fresh error={tried && p.password.length < 8 ? badPass : undefined} onEnter={go} />
      <T v="s" color={c.sub}>Davom etsangiz, <T v="s" style={{ textDecorationLine: 'underline' }} onPress={() => void openPrivacy()}>maxfiylik siyosatiga</T> rozilik bildirasiz.</T>
    </Screen>
  );
}
export function Kirish() {
  const nav = useNav(), s = useStore(), { busy, err, run } = useBusy(), [tried, setTried] = useState(false), p = s.pending;
  const go = () => { setTried(true); if (mail(p.email) && p.password) void run('email', s.login); };
  return (
    <Screen back title="Xush kelibsiz" footer={<><Btn busy={busy === 'email'} disabled={!!busy} onPress={go}>Kirish</Btn><Link onPress={() => nav.go('royxat')}>Yangi hisob ochish</Link></>}>
      <Google busy={busy} run={run} /><Err>{err}</Err>
      <Email error={tried && !mail(p.email) ? badMail : undefined} />
      <View><Pass error={tried && !p.password ? 'Parolni kiriting' : undefined} onEnter={go} />
        {s.config?.mail && <View style={{ alignSelf: 'flex-start' }}><Link onPress={() => nav.go('parol')}>Parolni unutdingizmi?</Link></View>}</View>
    </Screen>
  );
}
const Code = ({ value, set }: { value: string; set: (v: string) => void }) => <Field label="Xatdagi kod" value={value} onChangeText={t => set(t.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" keyboardType="number-pad" autoComplete="one-time-code" placeholder="000000" hint="Kod kelmasa, spam papkasini ham tekshiring." />;
export function Kod() {
  const s = useStore(), { busy, err, run } = useBusy(), [code, setCode] = useState(''), [sent, setSent] = useState(false);
  return (
    <Screen back title="Emailni tasdiqlang" footer={<Btn busy={busy === 'kod'} disabled={code.length < 6 || !!busy} onPress={() => run('kod', () => s.confirm(code))}>Tasdiqlash</Btn>}>
      <T color={c.sub}>{`${s.pending.email} manziliga 6 xonali kod yubordik.`}</T><Err>{err}</Err>
      <Code value={code} set={setCode} />
      <View style={{ alignSelf: 'flex-start' }}>{sent ? <T v="s">Yangi kod yuborildi.</T> : <Link onPress={() => run('qayta', async () => { await s.signup(); setSent(true); setCode(''); })}>Kodni qayta yuborish</Link>}</View>
    </Screen>
  );
}
export function Parol() {
  const s = useStore(), { busy, err, run } = useBusy(), [sent, setSent] = useState(false), [code, setCode] = useState('');
  return sent ? (
    <Screen back title="Yangi parol" footer={<Btn busy={!!busy} disabled={code.length < 6 || s.pending.password.length < 8} onPress={() => run('yangi', () => s.reset(code))}>Saqlash va kirish</Btn>}>
      <T color={c.sub}>{`${s.pending.email} bilan hisob bo‘lsa, unga kod yubordik.`}</T><Err>{err}</Err><Code value={code} set={setCode} /><Pass label="Yangi parol" fresh />
    </Screen>
  ) : (
    <Screen back title="Parolni tiklash" footer={<Btn busy={!!busy} disabled={!mail(s.pending.email)} onPress={() => run('kod', async () => { await s.sendReset(); s.setPending(p => ({ ...p, password: '' })); setSent(true); })}>Kod yuborish</Btn>}>
      <T color={c.sub}>Emailingizni yozing. Yangi parol qo‘yish uchun kod yuboramiz.</T><Err>{err}</Err><Email />
    </Screen>
  );
}
/** Vebda Google’dan qaytadigan sahifa. Telefonda kodni oynani ochgan ekranning o‘zi oladi. */
export function GoogleQaytish() {
  const nav = useNav(), s = useStore(), { code } = useLocalSearchParams<{ code?: string }>(), { err, setErr, run } = useBusy(), once = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || once.current) return;
    once.current = true;
    const v = webVerifier();
    if (code && v) void run('google', () => s.finishGoogle(code, v)); else setErr('Google orqali kirish tugamadi. Qayta urinib ko‘ring.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Screen center footer={err ? <Btn onPress={() => nav.reset('kirish')}>Kirishga qaytish</Btn> : undefined}>{err ? <Err>{err}</Err> : <View style={{ alignItems: 'center', gap: 18 }}><ActivityIndicator size="large" color={c.coral} /><T v="h2">Hisobingizga kirilmoqda</T></View>}</Screen>;
}
export const PrefForm = () => {
  const { prefs, setPrefs, user, setName } = useStore(), [name, set] = useState(user.name);
  return <>
    <Field label="Ismingiz" value={name} onChangeText={set} onBlur={() => { if (name.trim() !== user.name) setName(name.trim()); }} autoComplete="given-name" maxLength={60} />
    <Group title="Qaysi kiyimlarni kiyasiz?"><Chips items={[['Erkakcha', 'Erkakcha'], ['Ayolcha', 'Ayolcha'], ['Farqi yo‘q', 'Farqi yo‘q']]} value={prefs.cut} onChange={cut => setPrefs({ cut })} /></Group>
    <Group title="Sovuqqa qandaysiz?"><Chips items={[[-1, 'Tez sovqotaman'], [0, 'O‘rtacha'], [1, 'Tez isib ketaman']]} value={prefs.cold} onChange={cold => setPrefs({ cold })} />
      <T v="s" color={c.sub}>Shunga qarab kiyim bir pog‘ona qalinroq yoki yupqaroq tanlanadi.</T></Group>
  </>;
};
export function Sozlash() {
  const nav = useNav();
  return <Screen back title="O‘zingiz haqingizda" footer={<Btn onPress={() => nav.go('ruxsat')}>Davom etish</Btn>}><PrefForm /></Screen>;
}
export function Ruxsat() {
  const nav = useNav();
  return (
    <Screen back title="Nimalarga ruxsat berasiz?" footer={<Btn onPress={() => nav.go('boshlash')}>Tayyor</Btn>}>
      <T color={c.sub}>Hammasi ixtiyoriy. Keyin profil sahifasida o‘zgartirasiz.</T>
      <Permits />
    </Screen>
  );
}
export function Permits() {
  const s = useStore(), { prefs, setPrefs } = s;
  const loc = async (on: boolean) => {
    if (on && !(await s.locate(true).catch(() => null))) return s.setToast('Joylashuv aniqlanmadi yoki ruxsat berilmadi. Shaharni qo‘lda tanlasangiz ham bo‘ladi.');
    setPrefs({ locOk: on });
  };
  const bell = async (on: boolean) => {
    if (!(await syncReminder({ ...prefs, notify: on }, true))) return s.setToast('Bildirishnomaga ruxsat berilmadi. Telefon sozlamalaridan yoqing.');
    setPrefs({ notify: on });
  };
  return <View>
    <Toggle label="Joylashuv" hint="Turgan joyingizdagi havo uchun. Aniq nuqta emas, taxminan 1 km gacha yaxlitlangan joy olinadi." on={prefs.locOk} onChange={v => void loc(v)} />
    {(s.ai || s.look) && <Toggle label="AI yordami" hint={aiHint(s.aiName, s.look)} on={prefs.aiOk} onChange={aiOk => setPrefs({ aiOk })} />}
    {canNotify && <Toggle label="Ertalabki eslatma" hint="Har kuni bugungi to‘plamni ko‘rishni eslatadi." on={prefs.notify} onChange={v => void bell(v)} />}
  </View>;
}
export function Boshlash() {
  const nav = useNav(), { user, setPrefs } = useStore();
  return (
    <Screen title={`${user.name || 'Keling'}, shkafni to‘ldiramiz`} footer={<><Btn icon="kamera" onPress={() => { setPrefs({ onboarded: true }); nav.go('qoshish'); }}>Birinchi kiyimni qo‘shish</Btn><Link onPress={() => { setPrefs({ onboarded: true }); nav.reset('bugun'); }}>Keyinroq qo‘shaman</Link></>}>
      <T color={c.sub}>Birinchi tavsiya uchun kamida uchta narsa kerak.</T>
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        {([['koylak', 'Futbolka yoki ko‘ylak'], ['shim', 'Shim yoki yubka'], ['botinka', 'Bir juft poyabzal']] as const).map(([id, l]) => (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 18, backgroundColor: c.tile, borderRadius: 22, padding: 14 }}>
            <Need id={id} /><T v="h2" style={{ flex: 1 }}>{l}</T>
          </View>))}
      </View>
    </Screen>
  );
}
const Need = ({ id }: { id: string }) => <Cloth g={artwork.find(g => g.id === id)!} size={92} />;
