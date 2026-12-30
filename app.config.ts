import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Expo loyihasi ochilganda beriladigan ID. U bo‘lmasa ilova Expo Go’da baribir ishlaydi, faqat o‘zi yangilanmaydi. */
const projectId = process.env.EAS_PROJECT_ID;
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  ...(projectId && { extra: { eas: { projectId } }, updates: { url: `https://u.expo.dev/${projectId}` } }),
});
