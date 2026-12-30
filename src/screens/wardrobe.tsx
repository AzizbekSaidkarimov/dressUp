import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, useWindowDimensions, View } from 'react-native';
import { Garment, Kind, kinds, palette, day, Slot, slots, Style, styleLabel, warmthLabel, wear } from '../data';
import { Cloth, FlatLay } from '../garment';
import { useNav } from '../nav';
import { pickPhotos } from '../device';
import { blank, useStore } from '../store';
import { c } from '../theme';
import { Btn, Chips, Field, Group, Icon, IconBtn, Link, Row, Screen, T, Tile, Toggle } from '../ui';

type Filter = 'hammasi' | 'yuvish' | Slot;
export function Shkaf() {
  const nav = useNav(), s = useStore(), [flt, setF] = useState<Filter>('hammasi');
  const size = (Math.min(useWindowDimensions().width, 560) - 40 - 12) / 2;
  if (!s.wardrobe.length) return <Boshshkaf />;
  const list = s.wardrobe.filter(g => flt === 'hammasi' || (flt === 'yuvish' ? g.inWash : kinds[g.kind].slot === flt));
  return (
    <Screen tab="shkaf">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><T v="h1">Shkafim</T><T v="s" color={c.sub}>{`${s.wardrobe.length} ta kiyim`}</T></View><IconBtn n="plus" label="Kiyim qo‘shish" bg={c.coral} onPress={() => nav.go('qoshish')} style={{ width: 54, height: 54, borderRadius: 27 }} /></View>
      <Chips<Filter> scroll items={[['hammasi', 'Hammasi'], ...Object.entries(slots) as [Slot, string][], ['yuvish', 'Yuvishda']]} value={flt} onChange={setF} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 18 }}>{list.map(g => (
        <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={g.name + (g.inWash ? ', yuvishda' : '')} onPress={() => nav.go('kiyim', g.id)} style={({ pressed }) => ({ width: size, gap: 7, opacity: pressed ? .7 : 1 })}>
          <View><View style={{ opacity: g.inWash ? .45 : 1 }}><Tile g={g} size={size} /></View>{g.inWash && <View style={{ position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: c.white, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 }}><Icon n="kir" size={17} /><T v="s">Yuvishda</T></View>}</View>
          <T v="s" lines={1}>{g.name}</T>
        </Pressable>))}</View>
      {!list.length && <T color={c.sub}>Bu bo‘limda kiyim yo‘q.</T>}
    </Screen>
  );
}
function Boshshkaf() {
  const nav = useNav();
  return (
    <Screen tab="shkaf" title="Shkafingiz hali bo‘sh" footer={<Btn icon="kamera" onPress={() => nav.go('qoshish')}>Birinchi kiyimni qo‘shish</Btn>}>
      <T color={c.sub}>Kiyimlaringizni rasmga oling. Turi va rangini o‘zimiz aniqlaymiz.</T>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><View style={{ height: 6, borderRadius: 3, backgroundColor: c.ink, alignSelf: 'stretch' }} />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: -13 }}>{[0, 1, 2].map(i => <Icon key={i} n="bugun" size={104} color={i === 1 ? c.coral : '#8B83A0'} />)}</View></View>
    </Screen>
  );
}
export function Qoshish() {
  const nav = useNav(), s = useStore(), [busy, setBusy] = useState(false);
  const take = async (from: 'kamera' | 'galereya') => {
    setBusy(true);
    try { const list = await pickPhotos(from); if (list.length) { s.setQueue(list); nav.go('aniqlash'); } }
    catch (e) { s.setToast(e instanceof Error ? e.message : 'Rasmni ochib bo‘lmadi.'); } finally { setBusy(false); }
  };
  const hand = () => { s.setQueue([]); s.setDraft(blank()); nav.go('tahrir', 'yangi'); };
  return (
    <Screen dark back title="Kiyimni rasmga oling" footer={<><Btn k="coral" icon="kamera" disabled={busy} onPress={() => void take('kamera')}>Rasmga olish</Btn><Btn k="panel" icon="rasm" disabled={busy} onPress={() => void take('galereya')}>Galereyadan tanlash</Btn><Link color={c.white} onPress={hand}>Rasmsiz, qo‘lda kiritish</Link></>}>
      <View style={{ flex: 1, minHeight: 270, borderRadius: 28, backgroundColor: c.panel, alignItems: 'center', justifyContent: 'center' }}>
        {([[0, 0], [1, 0], [0, 1], [1, 1]] as const).map(([x, y]) => <View key={`${x}${y}`} style={{ position: 'absolute', width: 34, height: 34, borderColor: c.coral, [x ? 'right' : 'left']: 20, [y ? 'bottom' : 'top']: 20, [x ? 'borderRightWidth' : 'borderLeftWidth']: 4, [y ? 'borderBottomWidth' : 'borderTopWidth']: 4 }} />)}
        <Cloth g={{ kind: 'kurtka', color: palette[8][1] }} size={210} />
      </View>
      <T color={c.subDark}>Har rasmda bitta kiyim bo‘lsin, uni yorug‘ joyda to‘liq sig‘diring. Galereyadan birdaniga 10 tagacha tanlasangiz bo‘ladi.</T>
    </Screen>
  );
}
export function Aniqlash() {
  const nav = useNav(), s = useStore(), shot = s.queue[0], [err, setErr] = useState(''), once = useRef(false), ai = s.ai && s.prefs.aiOk;
  const read = async () => {
    if (!shot) return nav.back();
    setErr('');
    try { const r = await s.readPhoto(shot); s.setDraft(r.garment); s.setQueue(q => q.slice(1)); if (ai && !r.read) s.setToast('AI kiyimni aniqlay olmadi. Turini o‘zingiz tanlang.'); nav.replace('tahrir', 'yangi'); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Rasm yuklanmadi.'); }
  };
  useEffect(() => { if (!once.current) { once.current = true; void read(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Screen dark center back footer={err ? <Btn k="coral" onPress={() => void read()}>Qayta urinish</Btn> : undefined}>
      {shot && <Image source={{ uri: shot.uri }} resizeMode="cover" style={{ width: 290, height: 290, borderRadius: 28, alignSelf: 'center', backgroundColor: c.panel }} />}
      <T v="h1" color={c.white}>{err ? 'Rasm yuklanmadi' : ai ? 'Rasm o‘qilmoqda' : 'Rasm yuklanmoqda'}</T>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>{!err && <ActivityIndicator color={c.coral} />}<T color={c.subDark} style={{ flex: 1 }}>{err || (ai ? 'Turi, rangi va issiqligi aniqlanmoqda. Bir necha soniya oladi.' : 'Turi va rangini keyingi sahifada tanlaysiz.')}</T></View>
    </Screen>
  );
}
export function Tahrir() {
  const nav = useNav(), s = useStore(), old = s.wardrobe.find(x => x.id === nav.id), [busy, setBusy] = useState(false);
  const [g, setG] = useState<Garment>(() => old ?? s.draft ?? blank());
  // Aniqlangan tur ro‘yxat boshida turadi, aks holda u ekrandan tashqarida qoladi.
  const [order] = useState(() => (Object.keys(kinds) as Kind[]).sort((a, b) => +(b === g.kind) - +(a === g.kind)));
  const save = async () => {
    setBusy(true); const ok = await s.upsert({ ...g, name: g.name.trim() }); setBusy(false);
    if (!ok) return;
    s.setDraft(null);
    if (!old && s.queue.length) nav.replace('aniqlash'); else nav.reset('shkaf');
  };
  const up = (p: Partial<Garment>) => setG(o => ({ ...o, ...p }));
  return (
    <Screen back title={old ? 'Kiyimni tahrirlash' : g.name ? 'To‘g‘ri aniqladikmi?' : 'Kiyimni kiriting'} footer={<Btn busy={busy} disabled={!g.name.trim() || !g.styles.length} onPress={() => void save()}>{old ? 'Saqlash' : s.queue.length ? `Qo‘shish, yana ${s.queue.length} ta rasm bor` : 'Shkafga qo‘shish'}</Btn>}>
      <View style={{ alignItems: 'center', backgroundColor: c.tile, borderRadius: 26, padding: 12 }}><Cloth g={g} size={170} /></View>
      <Field label="Nomi" value={g.name} onChangeText={name => up({ name })} placeholder="Masalan, oq futbolka" maxLength={60} />
      <Group title="Turi"><Chips scroll items={order.map(k => [k, kinds[k].label])} value={g.kind} onChange={kind => up({ kind })} /></Group>
      <Group title={`Rangi: ${g.colorName.toLowerCase()}`}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{palette.map(([n, h]) => <Pressable key={n} accessibilityRole="radio" accessibilityLabel={n} accessibilityState={{ checked: n === g.colorName }} aria-checked={n === g.colorName} onPress={() => up({ color: h, colorName: n })} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: n === g.colorName ? c.coral : 'transparent', padding: 3 }}><View style={{ flex: 1, borderRadius: 20, backgroundColor: h, borderWidth: 1, borderColor: c.line }} /></Pressable>)}</View></Group>
      <Group title={`Issiqligi: ${warmthLabel[g.warmth].toLowerCase()}`}><View style={{ flexDirection: 'row', gap: 6 }}>{([1, 2, 3, 4, 5] as const).map(n => <Pressable key={n} accessibilityRole="radio" accessibilityLabel={warmthLabel[n]} accessibilityState={{ checked: n === g.warmth }} aria-checked={n === g.warmth} onPress={() => up({ warmth: n })} style={{ flex: 1, height: 48, justifyContent: 'center' }}><View style={{ height: 14 + n * 6, borderRadius: 8, backgroundColor: n <= g.warmth ? c.coral : c.tile }} /></Pressable>)}</View></Group>
      <Group title="Qachon kiyasiz?"><Chips<Style> multi items={Object.entries(styleLabel) as [Style, string][]} value={g.styles} onChange={v => up({ styles: g.styles.includes(v) ? g.styles.filter(x => x !== v) : [...g.styles, v] })} /></Group>
      <Toggle label="Suv o‘tkazmaydi" hint="Yomg‘ir va qorda tavsiya qilinadi" on={!!g.rainproof} onChange={rainproof => up({ rainproof })} />
    </Screen>
  );
}
export function Kiyim() {
  const nav = useNav(), s = useStore(), g = s.wardrobe.find(x => x.id === nav.id) ?? s.wardrobe[0], [ask, setAsk] = useState(false);
  if (!g) return <Boshshkaf />;
  const w = wear(g.id, s.history, day()), n = w.daysAgo, last = n === undefined ? 'Hali kiyilmagan' : n < 0 ? 'Rejada' : n === 0 ? 'Bugun' : `${n} kun oldin`;
  return (
    <Screen back right={<IconBtn n="qalam" label="Tahrirlash" onPress={() => nav.go('tahrir', g.id)} />} footer={ask
      ? <><T v="b">{`${g.name} shkafdan o‘chirilsinmi?`}</T><View style={{ flexDirection: 'row', gap: 10 }}><Btn k="soft" style={{ flex: 1 }} onPress={() => setAsk(false)}>Qoldirish</Btn><Btn k="danger" style={{ flex: 1 }} onPress={() => { s.remove(g.id); nav.reset('shkaf'); }}>O‘chirish</Btn></View></> : undefined}>
      <View style={{ alignItems: 'center', backgroundColor: c.tile, borderRadius: 28, paddingVertical: 22 }}><Cloth g={g} size={260} /></View>
      <View><T v="h1">{g.name}</T><T color={c.sub}>{`${kinds[g.kind].label}, ${g.colorName.toLowerCase()}`}</T></View>
      <View>
        <Toggle label="Yuvishda" hint="Toza bo‘lguncha tavsiya qilinmaydi" on={!!g.inWash} onChange={inWash => void s.upsert({ ...g, inWash })} />
        <Row title="Issiqligi" right={<T>{warmthLabel[g.warmth]}</T>} /><Row title="Uslubi" right={<T>{g.styles.map(x => styleLabel[x]).join(', ')}</T>} />
        <Row title="Necha marta kiyilgan" right={<T>{String(w.worn)}</T>} /><Row title="Oxirgi marta" right={<T>{last}</T>} />
        {!ask && <Row icon="savat" danger title="Shkafdan o‘chirish" onPress={() => setAsk(true)} right={<View />} />}
      </View>
    </Screen>
  );
}
export function Saqlangan() {
  const nav = useNav(), s = useStore(), w = Math.min(useWindowDimensions().width, 560) - 40;
  return (
    <Screen back title="Saqlangan to‘plamlar">
      {!s.saved.length && <><Icon n="yurak" size={56} /><T v="h2">Hali saqlanmagan</T><T color={c.sub}>Tavsiya yoqsa, yurakchani bosing. U shu yerda turadi.</T><Btn onPress={() => nav.reset('bugun')}>Bugungi tavsiya</Btn></>}
      {s.saved.map(({ id, items: ids }) => { const items = ids.map(i => s.wardrobe.find(g => g.id === i)).filter((x): x is Garment => !!x); return (
        <View key={id} style={{ backgroundColor: c.tile, borderRadius: 28, padding: 18, alignItems: 'center' }}><FlatLay items={items} w={Math.min(w - 60, 280)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 }}><T v="s" style={{ flex: 1 }}>{items.map(x => x.name).join(', ')}</T><IconBtn n="yurak" label="Saqlanganlardan olish" color={c.coral} fill={c.coral} onPress={() => s.toggleSaved(ids)} /></View></View>); })}
    </Screen>
  );
}
