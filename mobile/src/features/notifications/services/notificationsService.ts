import { apiClient } from '@/lib/apiClient';
import type { NotificationDto } from '@/types/api';

// Acceso a datos de push/notificaciones.
export const notificationsService = {
  registerPushToken(fcmToken: string, platform: string): Promise<void> {
    return apiClient.post('/users/push-token', { fcmToken, platform }).then(() => undefined);
  },

  list(): Promise<NotificationDto[]> {
    return apiClient.get<NotificationDto[]>('/notifications').then((r) => r.data);
  },

  markRead(id: string): Promise<void> {
    return apiClient.put(`/notifications/${id}/read`).then(() => undefined);
  },
};
