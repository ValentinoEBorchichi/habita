import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { alertKeys } from '@/features/alerts/hooks/useAlerts';
import {
  ReportHubEvents,
  ensureStarted,
  getSignalrConnection,
  onReconnected,
  release,
} from '@/lib/signalrClient';
import type { AlertListItemDto, AlertRealtimeStatus } from '@/types/api';

export interface MapRealtimeCoords {
  latitude: number;
  longitude: number;
}

// Feed en vivo del mapa: se suscribe a la zona de `coords` y alimenta las mismas cachés
// de lista que usan las queries. Una alerta nueva se agrega al inicio (sin duplicar por id);
// un cambio de estado invalida las listas para que el marcador se recoloree o desaparezca.
// `onRealtimeEvent` es un gancho opcional para que un llamador (ej. el Panel de autoridad)
// reaccione a la misma señal sin abrir una segunda suscripción a SignalR — no cambia nada
// para los llamadores que no lo pasan (mapa ciudadano, mapa autoridad).
export function useMapRealtime(
  coords: MapRealtimeCoords | null | undefined,
  onRealtimeEvent?: () => void,
): void {
  const qc = useQueryClient();
  const latitude = coords?.latitude;
  const longitude = coords?.longitude;

  // Ref en vez de dependencia directa: si el llamador pasa una arrow function inline (sin
  // useCallback), no queremos des-suscribir y re-suscribir a SignalR en cada render. La
  // actualización va en su propio efecto porque mutar un ref durante el render no es seguro
  // con el React Compiler.
  const onRealtimeEventRef = useRef(onRealtimeEvent);
  useEffect(() => {
    onRealtimeEventRef.current = onRealtimeEvent;
  }, [onRealtimeEvent]);

  useEffect(() => {
    if (latitude == null || longitude == null) return;
    let active = true;
    const conn = getSignalrConnection();

    const onNew = (item: AlertListItemDto) => {
      if (!active) return;
      qc.setQueriesData<AlertListItemDto[]>(
        { predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes('list') },
        (old) => {
          if (!old || old.some((a) => a.id === item.id)) return old; // evita duplicados
          return [item, ...old];
        },
      );
      onRealtimeEventRef.current?.();
    };

    const onStatus = (_payload: AlertRealtimeStatus) => {
      if (!active) return;
      // Los cambios de estado son poco frecuentes; se reconcilian las listas para que el
      // marcador se recoloree o desaparezca. Cancelled/False/Resolved los filtra el servidor.
      void qc.invalidateQueries({ queryKey: alertKeys.all });
      onRealtimeEventRef.current?.();
    };

    conn.on(ReportHubEvents.newReportNearby, onNew);
    conn.on(ReportHubEvents.statusChanged, onStatus);

    const subscribe = () => {
      void conn.invoke('SubscribeToArea', latitude, longitude).catch(() => {});
    };
    void ensureStarted()
      .then(() => {
        if (active) subscribe();
      })
      .catch(() => {});
    const offReconnect = onReconnected(subscribe);

    return () => {
      active = false;
      offReconnect();
      conn.off(ReportHubEvents.newReportNearby, onNew);
      conn.off(ReportHubEvents.statusChanged, onStatus);
      void conn.invoke('UnsubscribeFromArea', latitude, longitude).catch(() => {});
      void release();
    };
  }, [latitude, longitude, qc]);
}
