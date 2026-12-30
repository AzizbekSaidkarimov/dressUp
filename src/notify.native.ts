import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Prefs } from './data';

export const canNotify = true;
const ID = 'ertalab';
/** Eslatma telefonning o‘zida rejalashtiriladi, server kerak emas. false: ruxsat yo‘q. */
export async function syncReminder(p: Pick<Prefs, 'notify' | 'notifyHour'>, ask = false) {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  if (!p.notify) return true;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(ID, { name: 'Ertalabki eslatma', importance: Notifications.AndroidImportance.DEFAULT });
  const perm = ask ? await Notifications.requestPermissionsAsync() : await Notifications.getPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: ID, content: { title: 'Bugun nima kiyasiz?', body: 'Havo yangilandi. Bugungi to‘plamni ko‘ring.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: p.notifyHour, minute: 0, channelId: ID },
  });
  return true;
}
