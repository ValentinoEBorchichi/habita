import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  ReportHubEvents,
  ensureStarted,
  getSignalrConnection,
  onReconnected,
  release,
} from '@/lib/signalrClient';
import type { AlertDetailDto, AlertRealtimeStatus } from '@/types/api';

import { alertKeys } from './useAlerts';

// Suscribe el detalle abierto a su grupo de SignalR y mantiene la caché sincronizada:
// cada evento parchea los campos compartidos para un cambio instantáneo y luego invalida
// para reconciliar los campos por usuario. Devuelve statusPulseKey, que se incrementa en
// cada cambio de estado para que la UI haga un resaltado breve.
export function useAlertRealtime(alertId: string | undefined): { statusPulseKey: number } {
  const qc = useQueryClient();
  const [statusPulseKey, setStatusPulseKey] = useState(0);

  useEffect(() => {
    if (!alertId) return;
    let active = true;
    const conn = getSignalrConnection();

    const patchShared = (payload: AlertRealtimeStatus) => {
      qc.setQueryData<AlertDetailDto>(alertKeys.detail(alertId), (prev) =>
        prev
          ? {
              ...prev,
              status: payload.status,
              confirmationsCount: payload.confirmationsCount,
              falseCount: payload.falseCount,
              updatedAt: payload.updatedAt,
            }
          : prev,
      );
    };

    const onStatus = (payload: AlertRealtimeStatus) => {
      if (!active || payload.reportId !== alertId) return;
      // Una alerta cancelada se trata como inexistente: no se parchea el estado "Cancelled"
      // en el detalle abierto. Solo se reconcilia; el refetch devuelve 404 y la vista pasa a
      // "esta alerta ya no está disponible".
      if (payload.status !== 'Cancelled') patchShared(payload);
      // alertKeys.all cubre el detalle y todas las listas, así también se reconcilian mapa/listas.
      void qc.invalidateQueries({ queryKey: alertKeys.all });
      setStatusPulseKey((k) => k + 1);
    };

    const onConfirmations = (payload: AlertRealtimeStatus) => {
      if (!active || payload.reportId !== alertId) return;
      patchShared(payload);
      void qc.invalidateQueries({ queryKey: alertKeys.detail(alertId) });
    };

    conn.on(ReportHubEvents.statusChanged, onStatus);
    conn.on(ReportHubEvents.confirmationsUpdated, onConfirmations);

    // La pertenencia al grupo es por conexión: (re)unirse al iniciar y tras cada reconexión.
    const subscribe = () => {
      void conn.invoke('SubscribeToReport', alertId).catch(() => {});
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
      conn.off(ReportHubEvents.statusChanged, onStatus);
      conn.off(ReportHubEvents.confirmationsUpdated, onConfirmations);
      void conn.invoke('UnsubscribeFromReport', alertId).catch(() => {});
      void release();
    };
  }, [alertId, qc]);

  return { statusPulseKey };
}
