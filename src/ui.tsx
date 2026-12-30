import { ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { deg, hh, Hour } from './data';
import { Cloth, Look } from './garment';
import { useNav } from './nav';
import { c, f } from './theme';

const type = {
  h1: { fontFamily: f.x, fontSize: 32, lineHeight: 36, letterSpacing: -0.6 },
  h2: { fontFamily: f.b, fontSize: 21, lineHeight: 27, letterSpacing: -0.2 },
  b: { fontFamily: f.b, fontSize: 16, lineHeight: 22 },
  p: { fontFamily: f.r, fontSize: 16, lineHeight: 23 },
  s: { fontFamily: f.m, fontSize: 14, lineHeight: 19 },
} satisfies Record<string, TextStyle>;
export function T({ v = 'p', color = c.ink, style, children, lines, onPress }: { v?: keyof typeof type; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number; onPress?: () => void }) {
  return <Text onPress={onPress} accessibilityRole={onPress ? 'link' : v[0] === 'h' ? 'header' : undefined} numberOfLines={lines} style={[type[v], { color }, style]}>{children}</Text>;
}

const icons = {
  bugun: 'M12 3a2 2 0 0 1 1 3.700V9l8.500 6.500c1 .8.500 2.500-.9 2.500H3.400c-1.400 0-1.900-1.700-.9-2.500L11 9',
  safar: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  shkaf: 'M5 3h14v16H5ZM12 3v16M9.500 10v2.500M14.500 10v2.500M7 19v2M17 19v2',
  profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c.6-4.200 3.900-6 8-6s7.400 1.800 8 6',
  orqaga: 'M15 5l-7 7 7 7', ilgari: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', yurak: 'M12 20S4 15 4 9a4.300 4.300 0 0 1 8-2.200A4.300 4.300 0 0 1 20 9c0 6-8 11-8 11Z',
  almash: 'M4 8h14l-3.500-3.500M20 16H6l3.500 3.500', qidir: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l5 5', kamera: 'M4 8h4l1.500-2.500h5L16 8h4v11H4ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
  rasm: 'M4 5h16v14H4ZM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9.500h.01', qor: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9', yomgir: 'M7 15a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 15ZM8.500 18l-1 2.500M12.500 18l-1 2.500M16.500 18l-1 2.500',
  shamol: 'M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7', soat: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2', belgi: 'M5 12.500l4.500 4.500L19 7.500', yopish: 'M6 6l12 12M18 6L6 18',
  xat: 'M3 6h18v12H3ZM3 7l9 7 9-7', qongiroq: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15ZM10 21h4', qulf: 'M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3', savat: 'M5 7h14M10 4h4M7 7l1 13h8l1-13', kir: 'M4 4h16v16H4ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM7 6.500h2', uzilgan: 'M3 9a14 14 0 0 1 18 0M6.500 13a9 9 0 0 1 11 0M12 18h.01M4 4l16 16',
  chiqish: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', qalam: 'M4 20l1-4L16 5l3 3L8 19Z',
} as const;
export type IconName = keyof typeof icons;
export const Icon = ({ n, color = c.ink, size = 24, fill = 'none' }: { n: IconName; color?: string; size?: number; fill?: string }) =>
  <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><Path d={icons[n]} stroke={color} strokeWidth={1.9} fill={fill} strokeLinecap="round" strokeLinejoin="round" /></Svg>;

export function IconBtn({ n, label, onPress, color = c.ink, bg = 'transparent', fill, style }: { n: IconName; label: string; onPress: () => void; color?: string; bg?: string; fill?: string; style?: ViewStyle }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: pressed ? .6 : 1 }, style]}><Icon n={n} color={color} fill={fill} /></Pressable>;
}
const btn = { ink: [c.ink, c.white], coral: [c.coral, c.ink], soft: [c.tile, c.ink], panel: [c.panel, c.white], danger: [c.coralSoft, c.coralText] } as const;
export function Btn({ children, onPress, k = 'ink', icon, disabled, busy, style }: { children: string; onPress: () => void; busy?: boolean; k?: keyof typeof btn; icon?: IconName; disabled?: boolean; style?: ViewStyle }) {
  const [bg, fg] = btn[k];
  if (busy) disabled = true;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 54, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: bg, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .4 : pressed ? .75 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : icon && <Icon n={icon} color={fg} size={21} />}<T v="b" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{children}</T>
    </Pressable>
  );
}
export function Link({ children, onPress, color = c.ink }: { children: string; onPress: () => void; color?: string }) {
  return <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', alignItems: 'center', opacity: pressed ? .6 : 1 })}><T v="b" color={color} style={{ textDecorationLine: 'underline' }}>{children}</T></Pressable>;
}
export function Chips<V extends string | number>({ items, value, onChange, scroll, multi }: { items: [V, string][]; value: V | V[]; onChange: (v: V) => void; scroll?: boolean; multi?: boolean }) {
  const on = (v: V) => Array.isArray(value) ? value.includes(v) : v === value;
  const body = items.map(([v, l]) => (
    <Pressable key={v} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: on(v) }} aria-checked={on(v)} onPress={() => onChange(v)}
      style={({ pressed }) => ({ minHeight: 46, paddingHorizontal: 17, borderRadius: 23, justifyContent: 'center', backgroundColor: on(v) ? c.ink : c.tile, opacity: pressed ? .7 : 1 })}>
      <T v="s" color={on(v) ? c.white : c.ink} style={{ fontSize: 15 }}>{l}</T>
    </Pressable>));
  return scroll ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{body}</ScrollView>
    : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{body}</View>;
}
export function Field({ label, hint, error, ...p }: TextInputProps & { label: string; hint?: string; error?: string }) {
  const [on, setOn] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <T v="s">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={c.sub} onFocus={() => setOn(true)} onBlur={() => setOn(false)} {...p}
        style={{ minHeight: 54, borderRadius: 14, borderWidth: 2, borderColor: error ? c.coralText : on ? c.ink : c.line, paddingHorizontal: 15, fontFamily: f.r, fontSize: 17, color: c.ink, backgroundColor: c.white }} />
      {(error || hint) && <T v="s" color={error ? c.coralText : c.sub}>{error ?? hint}</T>}
    </View>
  );
}
export const Group = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 11 }}><T v="b">{title}</T>{children}</View>;
export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={label} onPress={() => onChange(!on)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 56, paddingVertical: 10 }}>
      <View style={{ flex: 1 }}><T v="b">{label}</T>{hint && <T v="s" color={c.sub}>{hint}</T>}</View>
      <View style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: on ? c.ink : '#8B83A0', alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: on ? c.coral : c.white }} /></View>
    </Pressable>
  );
}
export function Row({ icon, title, sub, onPress, right, left, danger }: { icon?: IconName; title: string; sub?: string; onPress?: () => void; right?: ReactNode; left?: ReactNode; danger?: boolean }) {
  const k = danger ? c.coralText : c.ink;
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, opacity: pressed ? .6 : 1 })}>
      {left ?? (icon && <Icon n={icon} color={k} />)}
      <View style={{ flex: 1 }}><T v="b" color={k}>{title}</T>{sub && <T v="s" color={c.sub}>{sub}</T>}</View>
      {right ?? (onPress && <Icon n="ilgari" size={19} color={c.sub} />)}
    </Pressable>
  );
}
export const Tile = ({ g, size, bg = c.tile }: { g: Look; size: number; bg?: string }) =>
  <View style={{ width: size, height: size, borderRadius: Math.min(20, size / 4), backgroundColor: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><Cloth g={g} size={g.photoUrl ? size : size * .78} /></View>;

/** Soatlik harorat: ustun balandligi haroratni ko‘rsatadi. */
export function HourStrip({ hours, from, to, dark }: { hours: (Hour & { hour: number })[]; from: number; to: number; dark?: boolean }) {
  const lo = Math.min(...hours.map(h => h.feels)), hi = Math.max(...hours.map(h => h.feels)), fg = dark ? c.white : c.ink;
  return (
    <View style={{ flexDirection: 'row', gap: 5, alignItems: 'flex-end', height: 128 }}>
      {hours.map(h => {
        const on = h.hour >= from && h.hour <= to;
        return (
          <View key={h.hour} accessible accessibilityLabel={`${hh(h.hour)}, ${deg(h.feels)}`} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
            <T v="s" color={fg} style={{ fontSize: 13 }}>{deg(h.feels)}</T>
            <View style={{ alignSelf: 'stretch', height: 16 + 52 * (h.feels - lo) / Math.max(1, hi - lo), borderRadius: 8, backgroundColor: on ? c.coral : dark ? '#51427A' : '#CFC5E3' }} />
            <T v="s" color={on ? fg : dark ? c.subDark : c.sub} style={{ fontSize: 13 }}>{String(h.hour).padStart(2, '0')}</T>
          </View>);
      })}
    </View>
  );
}

const tabs: [string, string, IconName][] = [['bugun', 'Bugun', 'bugun'], ['safarlar', 'Safar', 'safar'], ['shkaf', 'Shkaf', 'shkaf'], ['profil', 'Profil', 'profil']];
export function Screen({ children, title, back, right, dark, tab, footer, center }: { children: ReactNode; title?: string; back?: boolean; right?: ReactNode; dark?: boolean; tab?: string; footer?: ReactNode; center?: boolean }) {
  const i = useSafeAreaInsets(), nav = useNav(), bg = dark ? c.ink : c.white, fg = dark ? c.white : c.ink;
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: i.top }}>
        {(back || right) && <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 8 }}>
          {back && <IconBtn n="orqaga" label="Orqaga" onPress={nav.back} color={fg} />}<View style={{ flex: 1 }} />{right}
        </View>}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: back || right ? 6 : 18, paddingBottom: 28, gap: 24, flexGrow: 1, justifyContent: center ? 'center' : undefined, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        {title && <T v="h1" color={fg}>{title}</T>}
        {children}
      </ScrollView>
      {footer && <View style={{ padding: 20, paddingTop: 10, paddingBottom: tab ? 12 : 16 + i.bottom, gap: 8, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{footer}</View>}
      {tab && <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: dark ? c.panel : c.line, paddingBottom: i.bottom, backgroundColor: bg }}>
        {tabs.map(([to, l, n]) => {
          const on = to === tab;
          return (
            <Pressable key={to} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={l} onPress={() => nav.reset(to)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 64, gap: 3 }}>
              <Icon n={n} color={on ? (dark ? c.coral : c.ink) : dark ? c.subDark : c.sub} fill={on && n === 'bugun' ? undefined : 'none'} />
              <T v="s" color={on ? fg : dark ? c.subDark : c.sub} style={{ fontSize: 13, fontFamily: on ? f.b : f.m }}>{l}</T>
              {on && <View style={{ position: 'absolute', top: -1, width: 34, height: 3, borderRadius: 2, backgroundColor: c.coral }} />}
            </Pressable>);
        })}
      </View>}
    </View>
  );
}
