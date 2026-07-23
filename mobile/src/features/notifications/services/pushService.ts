import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { notificationsService } from './notificationsService';

// Sin esto, una push que llega con la app en PRIMER PLANO no se muestra (el sistema asume que
// la propia app la va a mostrar). No afecta background/killed (eso ya lo maneja el SO solo);
// se agrega igual para no dejar el gap. Se registra una sola vez, al importar este módulo.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Obligatorio en Android 8+: sin canal, una notificación push en background/killed no aparece.
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'General',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// Token NATIVO de FCM/APNs (no el Expo push token de getExpoPushTokenAsync): el backend habla
// FCM directo con Firebase Admin SDK, no a través del servicio de push de Expo, así que solo un
// token de dispositivo real le sirve.
export async function registerDeviceToken(): Promise<void> {
  await ensureAndroidChannel();
  const token = await Notifications.getDevicePushTokenAsync();
  await notificationsService.registerPushToken(String(token.data), Platform.OS);
}
