import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useState } from 'react';

import type { AlertDetailDto, AlertListItemDto, CreateAlertRequest, Priority } from '@/types/api';

import { alertsService } from '../services/alertsService';
import { storageService, type LocalPhoto } from '../services/storageService';
import { alertKeys } from './useAlerts';

// Resistencia, Chaco: coords de último recurso cuando no hay GPS ni geocodificación.
const FALLBACK_COORDS = { latitude: -27.4514, longitude: -58.9867 };

export interface CreateAlertInput {
  // Único campo obligatorio.
  categoryId: number;
  priority?: Priority;
  photo?: LocalPhoto;
  latitude?: number;
  longitude?: number;
  // Dirección geocodificada o texto manual; si no, "Ubicación aproximada".
  address?: string;
  // Notas opcionales + el texto libre de "Otro".
  description?: string;
  // Por ahora solo local: el backend aún no tiene el campo. Se conserva para que el
  // toggle guarde la intención del usuario y quede listo para conectar.
  notifyNeighbors?: boolean;
  // Solo para el marcador/ítem optimista.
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

// Flujo de crear alerta: sube la foto, publica la alerta, la muestra de forma
// optimista e invalida las queries. La alerta sin foto es válida; la foto nunca
// bloquea el envío.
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
          photoUrl = null; // la foto nunca bloquea el reporte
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
      // Solo las cachés de "list" (mapa + pestaña Alertas); mías/seguidas se refrescan al final.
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
