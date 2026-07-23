import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';

// Tap en una notificación push (app abierta, en background, o arranque en frío desde cero
// gracias a useLastNotificationResponse) → navega al detalle correcto según el rol. Las rutas
// y el scheme habita:// ya existen de la Fase 4; esto solo conecta el tap.
export function useNotificationResponseHandler(): void {
  const response = Notifications.useLastNotificationResponse();
  const { role } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!response) return;
    // Con la sesión todavía sin resolver no sabemos a qué stack navegar; se reintenta
    // cuando `role` cambie (el response no se limpia hasta ese momento).
    if (!role || role === 'anonymous') return;

    const data = response.notification.request.content.data as { reportId?: string } | undefined;
    const reportId = data?.reportId;
    Notifications.clearLastNotificationResponse();
    if (!reportId) return;

    router.push(role === 'authority' ? `/authority/alert/${reportId}` : `/alert/${reportId}`);
  }, [response, role, router]);
}
