import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useState } from 'react';

import type { AlertDetailDto, AlertListItemDto, CreateAlertRequest, Priority } from '@/types/api';

import { alertsService } from '../services/alertsService';
import { storageService, type LocalPhoto } from '../services/storageService';
import { alertKeys } from './useAlerts';

/** Resistencia, Chaco — last-resort coords when there's no GPS and no geocode (§1). */
const FALLBACK_COORDS = { latitude: -27.4514, longitude: -58.9867 };

export interface CreateAlertInput {
  /** The only required field (métrica MVP <40s). */
  categoryId: number;
  priority?: Priority;
  photo?: LocalPhoto;
  latitude?: number;
  longitude?: number;
  /** Reverse-geocoded GPS address or manual text; falls back to "Ubicación aproximada". */
  address?: string;
  /** Optional notes + the "Otro" free text. */
  description?: string;
  /**
   * ⚠️ Local-only today: the backend has no "notify neighbors" field; the
   * NewAlertNearby fan-out lands with SignalR (Fase 7/8). Kept so the UI toggle
   * persists the user's intent and is ready to wire. Not sent to the API yet.
   */
  notifyNeighbors?: boolean;
  /** Category display, only for the optimistic marker/list item. */
  categoryName?: string;
  categoryIconKey?: string;
}

type OptimisticContext = { previous: [QueryKey, AlertListItemDto[] | undefined][] };

function toOptimistic(input: CreateAlertInput): AlertListItemDto {
  const now = new Date().toISOString();
  return {
    id: `optimistic-${Date.now()}`,
    categoryId: input.categoryId,
    categoryName: input.categoryName ?? 'Reporte',
    categoryIconKey: input.categoryIconKey ?? 'paw-print',
    priority: input.priority ?? 'Medium',
    status: 'Pending',
    latitude: input.latitude ?? FALLBACK_COORDS.latitude,
    longitude: input.longitude ?? FALLBACK_COORDS.longitude,
    address: input.address?.trim() || 'Ubicación aproximada',
    description: input.description?.trim() || null,
    photoUrl: input.photo?.uri ?? null,
    confirmationsCount: 0,
    falseCount: 0,
    createdAt: now,
    updatedAt: now,
    distanceMeters: null,
    isFollowing: false,
    isMine: true,
  };
}

/**
 * Create-alert flow: uploads the photo to Firebase Storage, posts the alert, shows it
 * optimistically on the map/list, and invalidates the alert queries so the new
 * report appears for real (§ task 4). A photoless alert is valid; the photo never
 * blocks the submit.
 */
export function useCreateAlert() {
  const qc = useQueryClient();
  const [isUploadingPhoto, setUploadingPhoto] = useState(false);

  const mutation = useMutation<AlertDetailDto, unknown, CreateAlertInput, OptimisticContext>({
    mutationFn: async (input) => {
      let photoUrl: string | null = null;
      if (input.photo) {
        setUploadingPhoto(true);
        try {
          photoUrl = await storageService.uploadPhoto(input.photo);
        } catch {
          photoUrl = null; // photo never blocks the report
        } finally {
          setUploadingPhoto(false);
        }
      }

      const request: CreateAlertRequest = {
        categoryId: input.categoryId,
        priority: input.priority ?? 'Medium',
        latitude: input.latitude ?? FALLBACK_COORDS.latitude,
        longitude: input.longitude ?? FALLBACK_COORDS.longitude,
        address: input.address?.trim() || 'Ubicación aproximada',
        description: input.description?.trim() || null,
        photoUrl,
        organizationId: null,
      };
      return alertsService.create(request);
    },

    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: alertKeys.all });
      const previous = qc.getQueriesData<AlertListItemDto[]>({ queryKey: alertKeys.all });
      const optimistic = toOptimistic(input);
      // Only the nearby "list" caches (map + Alerts tab); mine/followed refresh on settle.
      qc.setQueriesData<AlertListItemDto[]>(
        { predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes('list') },
        (old) => (old ? [optimistic, ...old] : old),
      );
      return { previous };
    },

    onError: (_err, _input, ctx) => {
      ctx?.previous.forEach(([key, data]) => qc.setQueryData(key, data));
    },

    onSettled: () => {
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });

  return {
    createAlert: mutation.mutateAsync,
    isPending: mutation.isPending,
    isUploadingPhoto,
  };
}
