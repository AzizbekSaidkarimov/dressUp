import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, useWindowDimensions, View } from 'react-native';
import { day as dayAt, dayLabel, deg, Felt, Garment, hh, kinds, slots, warmthLabel, windowAt } from '../data';
import { FlatLay } from '../garment';
import { useNav } from '../nav';
import { useForecast, useStore } from '../store';
import { c } from '../theme';
import { Btn, HourStrip, Icon, IconBtn, Link, Row, Screen, T, Tile } from '../ui';

const useW = () => Math.min(useWindowDimensions().width, 560) - 40;
const Fact = ({ n, children, dark }: { n: 'shamol' | 'yomgir' | 'soat'; children: string; dark?: boolean }) =>
  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon n={n} size={19} color={dark ? c.subDark : c.sub} /><T v="s" color={dark ? c.white : c.ink}>{children}</T></View>;

export function Bugun() {
  const nav = useNav(), s = useStore(), w = useW(), { trip, advice, items } = s;
  useEffect(s.ensureAdvice, [s.ensureAdvice]);
  if (s.adviceState.error) return <Xato />;
  if (!advice || s.adviceState.busy) return <Tanlanmoqda />;
  if (!advice.outfits.length) return <Yetishmaydi />;
  const { there, now, outfits } = advice, ids = items.map(x => x.id), saved = s.saved.some(x => x.items.join() === ids.join()), far = trip.from.name !== trip.to.name;
  const names = ['Eng mos', 'Ikkinchi', 'Uchinchi'];
  return (
    <Screen dark tab="bugun" footer={<View style={{ flexDirection: 'row', gap: 10 }}>
      <Btn k="coral" style={{ flex: 1 }} onPress={() => nav.go('kiydim', s.wear())}>Shuni kiyaman</Btn>
      <IconBtn n="yurak" label={saved ? 'Saqlanganlardan olish' : 'To‘plamni saqlash'} bg={c.panel} color={saved ? c.coral : c.white} fill={saved ? c.coral : 'none'} onPress={() => s.toggleSaved(ids)} style={{ width: 54, height: 54, borderRadius: 16 }} />
    </View>}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Safar: ${trip.to.name}, ${dayLabel(trip.date)} ${hh(trip.hour)}. O‘zgartirish`} onPress={() => nav.go('safar')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.panel, borderRadius: 18, padding: 13, paddingHorizontal: 16, opacity: pressed ? .7 : 1 })}>
        <Icon n="safar" color={c.coral} />
        <View style={{ flex: 1 }}><T v="b" color={c.white}>{far ? `${trip.from.name} → ${trip.to.name}` : trip.to.name}</T><T v="s" color={c.subDark}>{`${dayLabel(trip.date)}, ${hh(trip.hour)} · ${s.purpose.label}`}</T></View>
        <Icon n="qalam" size={20} color={c.subDark} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Ob-havo tafsiloti" onPress={() => nav.go('obhavo')} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <T v="h1" color={c.white} style={{ fontSize: 66, lineHeight: 72, letterSpacing: -3 }}>{deg(there.minFeels)}</T>
        <View style={{ flex: 1, gap: 5 }}>
          <T v="s" color={c.white}>{far ? `dek seziladi. Turgan joyda ${deg(now.feels)}` : 'dek seziladi'}</T>
          <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}><Fact dark n="shamol">{`${there.wind} km/soat`}</Fact><Fact dark n="yomgir">{`${there.rain}%`}</Fact></View>
        </View>
        <Icon n="ilgari" size={19} color={c.subDark} />
      </Pressable>
      <Korinish key={ids.join()} items={items} w={Math.min(w, 330)} />
      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="radiogroup">
        {outfits.map((o, n) => (
          <Pressable key={o.items.join()} accessibilityRole="radio" accessibilityState={{ checked: n === s.index }} aria-checked={n === s.index} onPress={() => s.pick(n)} style={{ flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: n === s.index ? c.white : c.panel }}><T v="s" color={n === s.index ? c.ink : c.white}>{names[n]}</T></Pressable>))}
      </View>
      <T color={c.white}>{outfits[s.index].reason}</T>
      {advice.by === 'qoida' && s.ai && !s.prefs.aiOk && <Link color={c.white} onPress={() => nav.go('maxfiylik')}>AI tanlasin desangiz, yoqing</Link>}
    </Screen>
  );
}

const drawn = new Map<string, string>();
/** Yoyilgan kiyimlar va so‘ralsa AI chizgan 3D uslubidagi rasm. Rasm tekin limitni tejash uchun faqat tugma bosilganda yaratiladi. */
function Korinish({ items, w }: { items: Garment[]; w: number }) {
  const nav = useNav(), s = useStore(), ids = items.map(x => x.id), key = JSON.stringify([s.prefs.cut, items.map(g => [g.id, g.kind, g.color, g.photoId])]);
  const [on, setOn] = useState(drawn.has(key)), [busy, setBusy] = useState(false), url = drawn.get(key);
  const make = async () => {
    if (url) return setOn(!on);
    if (!s.prefs.aiOk) { s.setToast('3D rasm uchun AI yordamini yoqing.'); return nav.go('maxfiylik'); }
    setBusy(true);
    try { drawn.set(key, await s.drawLook(ids)); setOn(true); } catch (e) { s.setToast(e instanceof Error ? e.message : 'Rasm chiqmadi.'); } finally { setBusy(false); }
  };
  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="To‘plam tafsiloti" onPress={() => nav.go('toplam')} style={{ opacity: busy ? .35 : 1 }}>
        {on && url ? <Image source={{ uri: url }} accessibilityLabel={`3D rasm: ${items.map(x => x.name).join(', ')}`} accessibilityIgnoresInvertColors style={{ width: w, aspectRatio: 3 / 4, borderRadius: 24, backgroundColor: c.tile }} /> : <FlatLay items={items} w={w} />}
      </Pressable>
      {on && url && <T v="s" color={c.subDark} style={{ textAlign: 'center' }}>AI chizgan rasm, kiyimingizdan biroz farq qilishi mumkin.</T>}
      {s.look && <View accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch' }}><Btn k="panel" busy={busy} icon="rasm" onPress={() => void make()}>{busy ? '3D rasm chizilmoqda' : on && url ? 'Kiyimlarimni ko‘rsatish' : url ? '3D rasmni ko‘rsatish' : '3D rasmini yaratish'}</Btn></View>}
    </View>
  );
}
export function Toplam() {
  const nav = useNav(), s = useStore();
  return (
    <Screen back title="To‘plam tarkibi" footer={<Btn onPress={() => nav.go('kiydim', s.wear())}>Shuni kiyaman</Btn>}>
      <T color={c.sub}>{`${s.trip.to.name}, ${dayLabel(s.trip.date).toLowerCase()} ${hh(s.trip.hour)}, ${deg(s.advice?.there.minFeels ?? 0)}. Yoqmaganini almashtiring.`}</T>
      <View>{s.items.map(g => (
        <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}>
          <Pressable accessibilityRole="button" accessibilityLabel={g.name} onPress={() => nav.go('kiyim', g.id)}><Tile g={g} size={82} /></Pressable>
          <View style={{ flex: 1 }}><T v="s" color={c.sub}>{slots[kinds[g.kind].slot]}</T><T v="b">{g.name}</T><T v="s" color={c.sub}>{g.rainproof ? 'Suv o‘tkazmaydi' : warmthLabel[g.warmth]}</T></View>
          <IconBtn n="almash" label={`${g.name}: almashtirish`} bg={c.tile} onPress={() => nav.go('almashtirish', g.id)} />
        </View>))}</View>
    </Screen>
  );
}
export function Almashtirish() {
  const nav = useNav(), s = useStore(), old = s.items.find(x => x.id === nav.id) ?? s.items[0];
  if (!old) return <Screen back title="To‘plam yo‘q"><T>Avval safar uchun to‘plam tanlang.</T></Screen>;
  const alt = s.wardrobe.filter(x => kinds[x.kind].slot === kinds[old.kind].slot && x.id !== old.id && !s.items.includes(x));
  const outer = kinds[old.kind].slot === 'ustki';
  return (
    <Screen back title="Boshqasini tanlang">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.tile, borderRadius: 22, padding: 12 }}><Tile g={old} size={92} bg="transparent" /><View style={{ flex: 1 }}><T v="s" color={c.sub}>Hozir tanlangan</T><T v="h2">{old.name}</T></View></View>
      <View>{alt.map(g => {
        const cold = (outer && g.warmth < (s.advice?.needOuter ?? 0)) || (g.kind === 'shortik' && (s.advice?.there.minFeels ?? 0) < 20);
        const why = g.inWash ? 'Yuvishda' : cold ? 'Bu havoda sovqotasiz' : `${warmthLabel[g.warmth]}, havoga mos`;
        return <Row key={g.id} left={<Tile g={g} size={72} />} title={g.name} sub={why} onPress={g.inWash ? undefined : () => { s.swap(old.id, g.id); nav.back(); }} right={cold ? <Icon n="qor" color={c.rain} /> : g.inWash ? <Icon n="kir" color={c.sub} /> : undefined} />;
      })}</View>
      {!alt.length && <><T>Shkafda bu turdagi boshqa kiyim yo‘q.</T><Btn icon="plus" onPress={() => nav.go('qoshish')}>Kiyim qo‘shish</Btn></>}
    </Screen>
  );
}
function Tanlanmoqda() {
  const s = useStore(), [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(t); }, []);
  return (
    <Screen dark center tab="bugun">
      {!!s.items.length && <View style={{ alignItems: 'center', opacity: .35 }}><FlatLay items={s.items} w={250} /></View>}
      <T v="h1" color={c.white}>Kiyim tanlanmoqda</T>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><ActivityIndicator color={c.coral} />
        <T color={c.subDark} style={{ flex: 1 }}>{slow ? 'Server uyg‘onmoqda, birinchi ochilishda bir daqiqacha olishi mumkin.' : `${s.trip.to.name} ob-havosi va shkafingiz solishtirilmoqda.`}</T></View>
    </Screen>
  );
}
function Yetishmaydi() {
  const nav = useNav(), s = useStore(), miss = s.advice?.missing ?? [];
  return (
    <Screen tab="bugun" title="Bu havoga kiyim yetmayapti" footer={<Btn icon="plus" onPress={() => nav.go('qoshish')}>Kiyim qo‘shish</Btn>}>
      <T color={c.sub}>{`${s.trip.to.name}: ${deg(s.advice?.there.minFeels ?? 0)} dek seziladi. Shkafingizda quyidagilar topilmadi:`}</T>
      <View style={{ gap: 12 }}>{miss.map(m => <View key={m} style={{ backgroundColor: c.coralSoft, borderRadius: 20, padding: 20, flexDirection: 'row', gap: 14, alignItems: 'center' }}><Icon n="shkaf" size={30} /><T v="h2" style={{ flex: 1 }}>{m[0].toUpperCase() + m.slice(1)}</T></View>)}</View>
      <T color={c.sub}>Kiyim yuvishda bo‘lsa, uni shkafda “toza” deb belgilang.</T>
      <Link onPress={() => nav.reset('shkaf')}>Shkafni ochish</Link>
    </Screen>
  );
}
export function Obhavo() {
  const s = useStore(), { trip } = s, [name, setPlace] = useState(trip.to.name), place = name === trip.to.name ? trip.to : trip.from;
  const [day, setDay] = useState(trip.date), { hours, failed } = useForecast(place), hourOf = (t: string) => Number(t.slice(11, 13));
  const at = hours && windowAt(hours, day, trip.hour);
  if (!hours || !at) return <Screen dark back title="Ob-havo" center>{failed || hours ? <T color={c.white}>Ob-havoni olib bo‘lmadi. Internetni tekshirib, qayta oching.</T> : <ActivityIndicator size="large" color={c.coral} />}</Screen>;
  const h = hours.filter(x => x.time.startsWith(day)).map(x => ({ ...x, hour: hourOf(x.time) })).filter(x => x.hour >= 6 && x.hour % 2 === 0);
  return (
    <Screen dark back title="Ob-havo">
      {trip.from.name !== trip.to.name && <View style={{ flexDirection: 'row', gap: 8 }}>{[trip.from.name, trip.to.name].map((p, i) => <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: p === name }} aria-checked={p === name} onPress={() => setPlace(p)} style={{ flex: 1, minHeight: 58, borderRadius: 16, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: p === name ? c.white : c.panel }}><T v="s" color={p === name ? c.sub : c.subDark} style={{ fontSize: 13 }}>{i ? 'Boradigan joy' : 'Turgan joy'}</T><T v="b" color={p === name ? c.ink : c.white}>{p}</T></Pressable>)}</View>}
      <View><T v="h1" color={c.white} style={{ fontSize: 84, lineHeight: 92, letterSpacing: -4 }}>{deg(at.feels)}</T><T color={c.subDark}>{`${dayLabel(day)} ${hh(trip.hour)} da shunday seziladi. Havo ${deg(at.temp)}.`}</T></View>
      <HourStrip dark hours={h} from={trip.hour - 1} to={trip.hour + 3} />
      <T v="s" color={c.subDark}>Qizil ustunlar siz ko‘chada bo‘ladigan soatlar.</T>
      <View style={{ flexDirection: 'row', gap: 22 }}><Fact dark n="shamol">{`Shamol ${at.wind} km/soat`}</Fact><Fact dark n="yomgir">{`Yog‘in ${at.rain}%`}</Fact></View>
      <View>{[0, 1, 2, 3, 4, 5, 6].map(n => dayAt(n)).filter(d => hours.some(x => x.time.startsWith(d))).map(d => { const x = hours.filter(y => y.time.startsWith(d)).map(y => y.temp), on = d === day; return (
        <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setDay(d)} style={{ flexDirection: 'row', minHeight: 50, alignItems: 'center', borderBottomWidth: 1, borderColor: c.panel }}><T v={on ? 'b' : 'p'} color={c.white} style={{ flex: 1 }}>{dayLabel(d)}</T>{on && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.coral, marginRight: 14 }} />}<T color={c.subDark} style={{ width: 52, textAlign: 'right' }}>{deg(Math.min(...x))}</T><T v="b" color={c.white} style={{ width: 52, textAlign: 'right' }}>{deg(Math.max(...x))}</T></Pressable>); })}</View>
    </Screen>
  );
}
export function Kiydim() {
  const nav = useNav(), s = useStore(), w = useW();
  return (
    <Screen center footer={<><Btn onPress={() => nav.reset('bugun')}>Yaxshi</Btn><Link onPress={() => nav.go('fikr', nav.id)}>Hozir baho berish</Link></>}>
      <View style={{ alignItems: 'center', backgroundColor: c.tile, borderRadius: 28, paddingVertical: 18 }}><FlatLay items={s.items} w={Math.min(w - 40, 290)} /></View>
      <View style={{ gap: 10 }}><T v="h1">Yaxshi boring!</T><T color={c.sub}>To‘plam tarixga yozildi. Qaytgach, qulay bo‘lganini belgilang: keyingi tavsiya shunga qarab aniqlashadi.</T></View>
    </Screen>
  );
}
export function Fikr() {
  const nav = useNav(), s = useStore(), h = s.history.find(x => x.id === nav.id) ?? s.history[0];
  const [felt, setFelt] = useState(h?.felt);
  if (!h) return <Screen back title="Tarix bo‘sh"><T>Avval to‘plam kiying.</T></Screen>;
  const items = h.items.map(i => s.wardrobe.find(g => g.id === i)).filter((g): g is Garment => !!g);
  const opt: [Felt, string, 'qor' | 'belgi' | 'bugun', string][] = [['sovqotdim', 'Sovqotdim', 'qor', 'Keyingi safar qalinroq tanlaymiz'], ['qulay', 'Qulay bo‘ldi', 'belgi', 'Shu darajada qoldiramiz'], ['isib ketdim', 'Isib ketdim', 'bugun', 'Keyingi safar yengilroq tanlaymiz']];
  return (
    <Screen back title="Kiyim qulay bo‘ldimi?" footer={<Btn disabled={!felt} onPress={() => { s.feel(h, felt); nav.reset('tarix'); }}>Saqlash</Btn>}>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>{items.map(g => <Tile key={g.id} g={g} size={62} />)}</View>
      <T color={c.sub}>{`${h.place}, ${dayLabel(h.date).toLowerCase()}, ${deg(h.feels)}`}</T>
      <View style={{ gap: 10 }}>{opt.map(([k, l, n, sub]) => { const on = felt === k; return (
        <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => setFelt(k)} style={{ flexDirection: 'row', gap: 16, alignItems: 'center', padding: 18, borderRadius: 20, backgroundColor: on ? c.ink : c.tile }}><Icon n={n} size={30} color={on ? c.coral : c.ink} /><View style={{ flex: 1 }}><T v="b" color={on ? c.white : c.ink}>{l}</T><T v="s" color={on ? c.subDark : c.sub}>{sub}</T></View></Pressable>); })}</View>
    </Screen>
  );
}
function Xato() {
  const nav = useNav(), s = useStore(), { error, offline } = s.adviceState;
  return (
    <Screen dark center tab="bugun" footer={<><Btn k="coral" onPress={() => void s.advise()}>Qayta urinish</Btn><Btn k="panel" onPress={() => nav.go('safar')}>Safarni o‘zgartirish</Btn></>}>
      <Icon n={offline ? 'uzilgan' : 'yomgir'} size={92} color={c.coral} />
      <T v="h1" color={c.white}>{offline ? 'Internet yo‘q' : 'Tavsiya chiqmadi'}</T>
      <T color={c.subDark}>{offline ? 'Server bilan aloqa yo‘q. Ulanishni tekshirib, qayta urinib ko‘ring.' : error}</T>
    </Screen>
  );
}
