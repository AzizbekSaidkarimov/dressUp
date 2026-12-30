import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { dateLabel, dayLabel, deg, Garment, hh } from '../data';
import { Logo } from '../garment';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c } from '../theme';
import { Btn, Chips, Field, Group, Icon, Link, Row, Screen, T, Tile, Toggle } from '../ui';
import { canNotify, syncReminder } from '../notify';
import { openPrivacy, Permits, PrefForm } from './auth';

export function Profil() {
  const nav = useNav(), s = useStore();
  const Stat = ({ n, l, to }: { n: number; l: string; to: string }) => <Pressable accessibilityRole="button" accessibilityLabel={`${n} ${l}`} onPress={() => to === 'shkaf' ? nav.reset(to) : nav.go(to)} style={{ flex: 1, backgroundColor: c.tile, borderRadius: 20, padding: 15 }}><T v="h1">{String(n)}</T><T v="s" color={c.sub}>{l}</T></Pressable>;
  return (
    <Screen tab="profil">
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Logo size={52} /></View><View style={{ flex: 1 }}><T v="h1" lines={1}>{s.user.name || 'Profil'}</T><T v="s" color={c.sub} lines={1}>{s.user.email}</T></View></View>
      <View style={{ flexDirection: 'row', gap: 10 }}><Stat n={s.wardrobe.length} l="kiyim" to="shkaf" /><Stat n={s.history.length} l="kiyilgan" to="tarix" /><Stat n={s.saved.length} l="saqlangan" to="saqlangan" /></View>
      <View>
        <Row icon="soat" title="Kiyilgan kunlar" sub="Tarix va baholar" onPress={() => nav.go('tarix')} />
        <Row icon="yurak" title="Saqlangan to‘plamlar" onPress={() => nav.go('saqlangan')} />
        <Row icon="qor" title="Uslub va sovuqqa sezgirlik" sub={`${s.prefs.cut}, ${['tez sovqotaman', 'o‘rtacha', 'tez isib ketaman'][s.prefs.cold + 1]}`} onPress={() => nav.go('afzallik')} />
        {canNotify && <Row icon="qongiroq" title="Bildirishnomalar" sub={s.prefs.notify ? `Har kuni ${hh(s.prefs.notifyHour)} da` : 'O‘chirilgan'} onPress={() => nav.go('bildirishnoma')} />}
        <Row icon="qulf" title="Maxfiylik va ruxsatlar" onPress={() => nav.go('maxfiylik')} />
        <Row icon="chiqish" title="Hisobdan chiqish" onPress={() => s.signOut()} right={<View />} />
      </View>
    </Screen>
  );
}
export function Afzallik() {
  const nav = useNav();
  return <Screen back title="Uslub va sezgirlik" footer={<Btn onPress={nav.back}>Tayyor</Btn>}><PrefForm /></Screen>;
}
export function Tarix() {
  const nav = useNav(), s = useStore();
  return (
    <Screen back title="Kiyilgan kunlar">
      {!s.history.length && <T color={c.sub}>“Shuni kiyaman”ni bossangiz, to‘plam shu yerga yoziladi.</T>}
      {s.history.map(h => { const items = h.items.map(i => s.wardrobe.find(g => g.id === i)).filter((x): x is Garment => !!x); return (
        <View key={h.id} style={{ gap: 11, borderBottomWidth: 1, borderColor: c.line, paddingBottom: 12 }}>
          <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><T v="h2">{dayLabel(h.date)}</T><T v="s" color={c.sub}>{`${dateLabel(h.date)}, ${h.place}, ${h.purpose}`}</T></View><T v="h2">{deg(h.feels)}</T></View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{items.map(g => <Tile key={g.id} g={g} size={64} />)}</View>
          <Pressable accessibilityRole="button" onPress={() => nav.go('fikr', h.id)} style={{ minHeight: 48, flexDirection: 'row', gap: 9, alignItems: 'center' }}><Icon n={h.felt === 'sovqotdim' ? 'qor' : h.felt ? 'belgi' : 'qalam'} size={20} color={h.felt === 'sovqotdim' ? c.rain : c.ink} /><T v="b">{h.felt ? { sovqotdim: 'Sovqotdim', qulay: 'Qulay bo‘ldi', 'isib ketdim': 'Isib ketdim' }[h.felt] : 'Baho berish'}</T></Pressable>
        </View>); })}
    </Screen>
  );
}
export function Bildirishnoma() {
  const s = useStore(), { prefs, setPrefs } = s;
  const change = async (p: { notify?: boolean; notifyHour?: number }) => {
    if (await syncReminder({ ...prefs, ...p }, true)) setPrefs(p); else s.setToast('Bildirishnomaga ruxsat berilmadi. Telefon sozlamalaridan yoqing.');
  };
  return (
    <Screen back title="Bildirishnomalar">
      <Toggle label="Ertalabki eslatma" hint="Bugungi to‘plamni ko‘rishni eslatadi" on={prefs.notify} onChange={notify => void change({ notify })} />
      {prefs.notify && <Group title="Qachon eslatamiz?"><Chips items={[6, 7, 8, 9].map(h => [h, hh(h)])} value={prefs.notifyHour} onChange={notifyHour => void change({ notifyHour })} /></Group>}
    </Screen>
  );
}
export function Maxfiylik() {
  const nav = useNav();
  return (
    <Screen back title="Maxfiylik va ruxsatlar">
      <Permits />
      <View style={{ backgroundColor: c.tile, borderRadius: 22, padding: 18, gap: 6 }}><T v="b">Rasmlaringiz boshqalarga ko‘rsatilmaydi</T><T color={c.sub}>Ular hisobingizda saqlanadi. AI yordami yoqilgan bo‘lsa, yuqorida yozilgan xizmatlarga ham yuboriladi.</T></View>
      <View><Row icon="qulf" title="Maxfiylik siyosati" onPress={() => void openPrivacy()} /><Row icon="savat" danger title="Hisobni o‘chirish" sub="Barcha ma’lumot bilan birga" onPress={() => nav.go('ochirish')} /></View>
    </Screen>
  );
}
export function Ochirish() {
  const nav = useNav(), s = useStore(), [t, setT] = useState(''), [busy, setBusy] = useState(false);
  const del = async () => { setBusy(true); try { await s.deleteAccount(); } catch (e) { s.setToast(e instanceof Error ? e.message : 'O‘chirilmadi.'); setBusy(false); } };
  return (
    <Screen back title="Hisobni o‘chirish" footer={<><Btn k="danger" busy={busy} disabled={t.trim().toLowerCase() !== 'roziman'} onPress={() => void del()}>Butunlay o‘chirish</Btn><Link onPress={nav.back}>Bekor qilish</Link></>}>
      <T>Quyidagilar o‘chadi va qaytarib bo‘lmaydi:</T>
      <View>{[`${s.wardrobe.length} ta kiyim va rasmlari`, `${s.saved.length} ta saqlangan to‘plam`, 'Safarlar, tarix va baholar'].map(x => <Row key={x} icon="yopish" title={x} />)}</View>
      <Field label="Tasdiqlash uchun “roziman” deb yozing" value={t} onChangeText={setT} autoCapitalize="none" autoCorrect={false} />
    </Screen>
  );
}
