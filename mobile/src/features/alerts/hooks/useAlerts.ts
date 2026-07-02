import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

/** Nearby alerts list (citizen map + alerts tab, authority list). */
export function useAlerts(filters: AlertFilters = {}) {
  return useQuery({
    queryKey: alertKeys.list(filters),
    queryFn: () => alertsService.list(filters),
  });
}

/**
 * Paginated alerts (newest-first) with real server-side Skip/Take. Drives the authority
 * list's infinite scroll: each page is fetched on demand; `getNextPageParam` stops when the
 * last page was reached. Distinct cache key from {@link useAlerts} so the map is unaffected.
 */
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

/** Citizen: confirm / reject an alert. */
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

/**
 * Citizen: toggle follow on an alert. Pass the current `isFollowing` so the mutation
 * knows whether to follow (POST) or unfollow (DELETE).
 */
export function useFollowAlert(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (isFollowing: boolean) =>
      isFollowing ? alertsService.unfollow(id) : alertsService.follow(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: alertKeys.followed() });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

/**
 * Delete (soft-cancel) an alert. Allowed for the owner (Citizen / guest) or an Authority,
 * only while Pending and unvalidated — the backend enforces it. Invalidates every alert query
 * so the cancelled report disappears from the map and all lists.
 */
export function useDeleteAlert(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => alertsService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

/** Authority: change operational status (with optional internal note). */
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
