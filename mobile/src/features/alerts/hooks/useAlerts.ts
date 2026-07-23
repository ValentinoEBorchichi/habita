import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { usePushRegistration } from '@/features/notifications/PushRegistrationProvider';
import type { AlertFilters, AlertStatus, ValidationVote } from '@/types/api';

import { alertsService } from '../services/alertsService';

const DEFAULT_PAGE_SIZE = 20;

export const alertKeys = {
  all: ['alerts'] as const,
  list: (filters: AlertFilters) => [...alertKeys.all, 'list', filters] as const,
  paged: (filters: AlertFilters) => [...alertKeys.all, 'paged', filters] as const,
  followed: () => [...alertKeys.all, 'followed'] as const,
  mine: () => [...alertKeys.all, 'mine'] as const,
  detail: (id: string) => [...alertKeys.all, 'detail', id] as const,
};

// Lista de alertas cercanas (mapa y pestaña del ciudadano, lista de autoridad).
export function useAlerts(filters: AlertFilters = {}) {
  return useQuery({
    queryKey: alertKeys.list(filters),
    queryFn: () => alertsService.list(filters),
  });
}

// Alertas paginadas (más nuevas primero) con paginado del servidor. Alimenta el scroll
// infinito de la lista de autoridad. Usa una clave de caché distinta de useAlerts.
export function useInfiniteAlerts(filters: AlertFilters = {}, pageSize = DEFAULT_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: alertKeys.paged({ ...filters, pageSize }),
    queryFn: ({ pageParam }) => alertsService.listPaged(filters, pageParam, pageSize),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
  });
}

export function useFollowedAlerts(enabled = true) {
  return useQuery({
    queryKey: alertKeys.followed(),
    queryFn: () => alertsService.followed(),
    enabled,
  });
}

export function useMyAlerts(enabled = true) {
  return useQuery({
    queryKey: alertKeys.mine(),
    queryFn: () => alertsService.mine(),
    enabled,
  });
}

export function useAlert(id: string | undefined) {
  return useQuery({
    queryKey: alertKeys.detail(id ?? ''),
    queryFn: () => alertsService.getById(id as string),
    enabled: !!id,
  });
}

// Ciudadano: confirmar / rechazar una alerta.
export function useValidateAlert(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vote: ValidationVote) => alertsService.validate(id, vote),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

// Ciudadano: seguir / dejar de seguir una alerta. Se pasa el isFollowing actual para
// saber si hay que seguir (POST) o dejar de seguir (DELETE).
export function useFollowAlert(id: string) {
  const qc = useQueryClient();
  const push = usePushRegistration();
  return useMutation({
    mutationFn: (isFollowing: boolean) =>
      isFollowing ? alertsService.unfollow(id) : alertsService.follow(id),
    onSuccess: (_data, wasFollowing) => {
      void qc.invalidateQueries({ queryKey: alertKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: alertKeys.followed() });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
      // Recién empezó a seguir (no al dejar de seguir): momento "relevante" para pedir
      // notificaciones si todavía no se pidió.
      if (!wasFollowing) push.requestOnce();
    },
  });
}

// Elimina (cancela) una alerta. Permitido al dueño o a una autoridad, solo mientras
// esté pendiente y sin validar (lo controla el backend). Invalida todas las queries.
export function useDeleteAlert(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => alertsService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

// Autoridad: cambiar el estado operativo (con nota interna opcional).
export function useSetAlertStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { status: AlertStatus; internalNote?: string }) =>
      alertsService.setStatus(id, input.status, input.internalNote),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}
