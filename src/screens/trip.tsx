import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { api } from '../api';
import { cities, dateLabel, day as dayAt, dayLabel, deg, hh, Place as Where, purposes, Trip } from '../data';
import { useNav } from '../nav';
import { useStore, useWindow } from '../store';
import { c } from '../theme';
import { Btn, Chips, Field, Group, Icon, IconBtn, Row, Screen, T } from '../ui';

const Feels = ({ p, date, hour, color, v = 'h2', min }: { p: Where; date: string; hour: number; color: string; v?: 'h1' | 'h2'; min?: boolean }) => { const w = useWindow(p, date, hour); return <T v={v} color={color}>{w ? deg(min ? w.minFeels : w.feels) : '…'}</T>; };
function Stop({ k, label, trip }: { k: 'from' | 'to'; label: string; trip: Trip }) {
  const nav = useNav();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${trip[k].name}`} onPress={() => nav.go('joy', k)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15, minHeight: 74, opacity: pressed ? .6 : 1 })}>
      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: k === 'to' ? c.coral : c.ink, backgroundColor: k === 'to' ? c.coral : 'transparent' }} />
      <View style={{ flex: 1 }}><T v="s" color={c.sub}>{label}</T><T v="h2">{trip[k].name}</T></View>
      <Feels p={trip[k]} date={trip.date} hour={trip.hour} color={c.sub} />
    </Pressable>);
}
export function Safar() {
  const nav = useNav(), s = useStore(), { trip } = s;
  return (
    <Screen back title="Qayerga borasiz?" footer={<Btn onPress={() => { s.addPlan(); nav.reset('bugun'); }}>Kiyim tanlash</Btn>}>
      <View style={{ backgroundColor: c.tile, borderRadius: 22 }}><Stop k="from" label="Turgan joyim" trip={trip} /><View style={{ height: 1, backgroundColor: c.line, marginLeft: 43 }} /><Stop k="to" label="Boradigan joyim" trip={trip} /></View>
      <Group title="Kun"><Chips scroll items={[0, 1, 2, 3, 4, 5, 6].map(n => dayAt(n)).map(d => [d, dayLabel(d)])} value={trip.date} onChange={date => s.setTrip({ date })} /></Group>
      <Group title="Chiqish vaqti">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.tile, borderRadius: 22, padding: 8 }}>
          <IconBtn n="orqaga" label="Bir soat oldin" bg={c.white} onPress={() => s.setTrip({ hour: (trip.hour + 23) % 24 })} />
          <T v="h1">{hh(trip.hour)}</T>
          <IconBtn n="ilgari" label="Bir soat keyin" bg={c.white} onPress={() => s.setTrip({ hour: (trip.hour + 1) % 24 })} />
        </View></Group>
      <Group title="Nima uchun?"><Chips items={purposes.map(p => [p.id, p.label])} value={trip.purpose} onChange={purpose => s.setTrip({ purpose })} /></Group>
    </Screen>
  );
}
const norm = (x: string) => x.toLowerCase().replace(/[‘’'`ʻ]/g, '');
export function Joy() {
  const nav = useNav(), s = useStore(), k = nav.id === 'from' ? 'from' : 'to', [q, setQ] = useState(''), [busy, setBusy] = useState(false);
  const [far, setFar] = useState<{ q: string; list: Where[]; failed?: boolean }>({ q: '', list: [] }), text = q.trim();
  useEffect(() => {
    if (text.length < 2) return;
    let live = true;
    const t = setTimeout(() => api<Where[]>('GET', `/places?q=${encodeURIComponent(text)}`).then(list => { if (live) setFar({ q: text, list }); }, () => { if (live) setFar({ q: text, list: [], failed: true }); }), 400);
    return () => { live = false; clearTimeout(t); };
  }, [text]);
  const near = cities.filter(x => norm(x.name + ' ' + x.region).includes(norm(text)));
  const list = [...near, ...(text.length > 1 && far.q === text ? far.list.filter(x => !near.some(n => Math.abs(n.lat - x.lat) + Math.abs(n.lon - x.lon) < .15)) : [])];
  const searching = text.length > 1 && far.q !== text;
  const set = (p: Where) => { s.setTrip({ [k]: p }); nav.back(); };
  const gps = async () => { setBusy(true); const p = await s.locate(true).catch(() => null); setBusy(false); if (p) { s.setPrefs({ locOk: true }); set(p); } else s.setToast('Joylashuv aniqlanmadi yoki ruxsat berilmadi. Shaharni ro‘yxatdan tanlang.'); };
  return (
    <Screen back title={k === 'from' ? 'Turgan joyingiz' : 'Boradigan joyingiz'}>
      <Field label="Shahar yoki joy nomi" value={q} onChangeText={setQ} placeholder="Masalan, Samarqand yoki Istanbul" autoCorrect={false} />
      <View>
        {k === 'from' && !text && <Row icon="safar" title="Hozirgi joylashuvim" sub="Telefon joylashuvidan aniqlash" onPress={() => void gps()} right={busy ? <ActivityIndicator color={c.ink} /> : undefined} />}
        {list.map(x => <Row key={`${x.lat},${x.lon}`} title={x.name} sub={x.region} onPress={() => set(x)} />)}
        {searching && <View style={{ paddingVertical: 18 }}><ActivityIndicator color={c.ink} /></View>}
      </View>
      {!list.length && !searching && <View style={{ gap: 8 }}><Icon n="qidir" size={40} /><T v="h2">{far.failed ? 'Qidirib bo‘lmadi' : `“${text}” topilmadi`}</T><T color={c.sub}>{far.failed ? 'Internetni tekshiring yoki ro‘yxatdagi shaharni tanlang.' : 'Yozilishini tekshiring yoki yaqin shaharni tanlang.'}</T></View>}
    </Screen>
  );
}
export function Safarlar() {
  const nav = useNav(), s = useStore();
  return (
    <Screen tab="safarlar" title="Safarlar" footer={<Btn icon="plus" onPress={() => nav.go('safar')}>Yangi safar</Btn>}>
      {!s.plans.length && <><T v="h2">Hozircha safar yo‘q</T><T color={c.sub}>Qayerga borishingizni yozing, kiyimni oldindan tanlab qo‘yamiz.</T></>}
      <View style={{ gap: 12 }}>{s.plans.map((p, n) => {
        const dark = n === 0, fg = dark ? c.white : c.ink, sub = dark ? c.subDark : c.sub;
        return (
          <View key={p.id} style={{ backgroundColor: dark ? c.ink : c.tile, borderRadius: 24, padding: 18, paddingBottom: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${p.to.name}, ${dayLabel(p.date)}. To‘plamni ko‘rish`} onPress={() => { s.setTrip({ from: p.from, to: p.to, date: p.date, hour: p.hour, purpose: p.purpose }); nav.reset('bugun'); }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T v="s" color={sub}>{`${dayLabel(p.date)}, ${dateLabel(p.date)}, ${hh(p.hour)}`}</T><T v="h2" color={fg}>{p.to.name}</T><T v="s" color={sub}>{purposes.find(x => x.id === p.purpose)!.label}</T></View><Feels v="h1" min p={p.to} date={p.date} hour={p.hour} color={fg} /></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}><T v="b" color={dark ? c.coral : c.ink}>To‘plamni ko‘rish</T><View style={{ flex: 1 }} /></View>
            </Pressable>
            <IconBtn n="savat" label={`${p.to.name} safarini o‘chirish`} color={sub} onPress={() => s.removePlan(p.id)} style={{ position: 'absolute', right: 8, bottom: 6 }} />
          </View>);
      })}</View>
    </Screen>
  );
}
