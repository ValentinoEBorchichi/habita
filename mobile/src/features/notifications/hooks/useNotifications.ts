import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { NotificationDto } from '@/types/api';

import { notificationsService } from '../services/notificationsService';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationKeys.all, 'list'] as const,
};

export function useNotifications() {
  return useQuery({
    queryKey: notificationKeys.list(),
    queryFn: () => notificationsService.list(),
  });
}

// Marca una notificación como leída. Actualización optimista sobre la lista en caché.
export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsService.markRead(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: notificationKeys.list() });
      const previous = qc.getQueryData<NotificationDto[]>(notificationKeys.list());
      qc.setQueryData<NotificationDto[]>(notificationKeys.list(), (old) =>
        old?.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(notificationKeys.list(), ctx.previous);
    },
  });
}
