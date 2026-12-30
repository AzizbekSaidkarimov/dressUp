import { router, Stack, useGlobalSearchParams, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Nav, NavContext } from '../nav';
import { Providers } from '../providers';
import { useStore } from '../store';
import { c } from '../theme';
import { Icon, T } from '../ui';

const path = (n: string) => (n === 'xush' ? '/' : `/${n}`) as '/';
const roots = ['bugun', 'safarlar', 'shkaf', 'profil', 'xush', 'kirish'];
const open = ['', 'royxat', 'kirish', 'kod', 'parol', 'google'];
const to = (n: string, i?: string) => ({ pathname: path(n), params: i ? { id: i } : {} });
const reset = (n: string) => {
  if (router.canDismiss()) router.dismissAll();
  router.replace(path(roots.includes(n) ? n : 'bugun'));
  if (!roots.includes(n)) router.push(path(n));
};

function Shell() {
  const { id } = useGlobalSearchParams<{ id?: string }>(), page = useSegments()[0] ?? '', s = useStore(), inset = useSafeAreaInsets();
  const goal = s.status === 'out' && !open.includes(page) ? 'xush' : s.status === 'in' && open.includes(page) ? (s.prefs.onboarded || s.wardrobe.length ? 'bugun' : 'sozlash') : '';
  useEffect(() => { if (goal) { if (router.canDismiss()) router.dismissAll(); router.replace(path(goal)); } }, [goal]);
  useEffect(() => { if (!s.toast) return; const t = setTimeout(() => s.setToast(''), 6000); return () => clearTimeout(t); }, [s.toast]); // eslint-disable-line react-hooks/exhaustive-deps
  const nav: Nav = { id, reset, go: (n, i) => router.push(to(n, i)), replace: (n, i) => router.replace(to(n, i)), back: () => router.canGoBack() ? router.back() : router.replace(path(s.status === 'in' ? 'bugun' : 'xush')) };
  return (
    <NavContext.Provider value={nav}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' } }} />
      {(s.status === 'loading' || !!goal) && <View style={{ position: 'absolute', inset: 0, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={c.coral} /></View>}
      {!!s.toast && <Pressable accessibilityRole="alert" onPress={() => s.setToast('')} style={{ position: 'absolute', top: inset.top + 10, left: 14, right: 14, maxWidth: 532, marginHorizontal: 'auto', backgroundColor: c.coralSoft, borderRadius: 16, borderWidth: 1, borderColor: c.coral, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}><T v="s" color={c.coralText} style={{ flex: 1 }}>{s.toast}</T><Icon n="yopish" size={18} color={c.coralText} /></Pressable>}
    </NavContext.Provider>
  );
}
export default function Layout() { return <Providers><Shell /></Providers>; }
