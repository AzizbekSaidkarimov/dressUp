import { Onest_400Regular } from '@expo-google-fonts/onest/400Regular';
import { Onest_500Medium } from '@expo-google-fonts/onest/500Medium';
import { Onest_700Bold } from '@expo-google-fonts/onest/700Bold';
import { Onest_800ExtraBold } from '@expo-google-fonts/onest/800ExtraBold';
import { useFonts } from 'expo-font';
import { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from './store';

export function Providers({ children }: { children: ReactNode }) {
  const [ok, err] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_700Bold, Onest_800ExtraBold });
  if (!ok && !err) return null;
  return <SafeAreaProvider><StoreProvider>{children}</StoreProvider></SafeAreaProvider>;
}
