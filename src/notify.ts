import type { Prefs } from './data';
/** Veb: brauzerda har kunlik eslatma yo‘q. Telefon uchun notify.native.ts ishlaydi. */
export const canNotify = false;
export async function syncReminder(_p: Pick<Prefs, 'notify' | 'notifyHour'>, _ask = false) { return false; }
