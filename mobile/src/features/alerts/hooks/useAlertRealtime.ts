import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  AlertHubEvents,
  ensureStarted,
  getSignalrConnection,
  onReconnected,
  release,
} from '@/lib/signalrClient';
import type { AlertDetailDto, AlertRealtimeStatus } from '@/types/api';

import { alertKeys } from './useAlerts';

/**
 * Subscribes the open alert detail to its SignalR group and keeps the EXISTING TanStack Query
 * cache in sync (no parallel state): every event patches the shared fields of `alertKeys.detail(id)`
 * for an instant flip, then invalidates so the per-user fields (hasValidated/canDelete) reconcile
 * from the server. Returns `statusPulseKey`, which bumps on each status change so the UI can play a
 * brief, non-intrusive highlight (no toast).
 *
 * UI → hooks (TanStack Query) → client (signalrClient) → Hub.
 */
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
      if (!active || payload.alertId !== alertId) return;
      // A cancelled alert reads as gone: don't patch the "Cancelled" state into the open detail
      // (it would flash a terminal badge on a report that's about to 404). Just reconcile — the
      // detail refetch returns 404 and the view falls back to "esta alerta ya no está disponible".
      if (payload.status !== 'Cancelled') patchShared(payload);
      // alertKeys.all covers the detail + every list, so the map/lists reconcile too.
      void qc.invalidateQueries({ queryKey: alertKeys.all });
      setStatusPulseKey((k) => k + 1);
    };

    const onConfirmations = (payload: AlertRealtimeStatus) => {
      if (!active || payload.alertId !== alertId) return;
      patchShared(payload);
      void qc.invalidateQueries({ queryKey: alertKeys.detail(alertId) });
    };

    conn.on(AlertHubEvents.statusChanged, onStatus);
    conn.on(AlertHubEvents.confirmationsUpdated, onConfirmations);

    // Group membership is per-connection: (re)join on start and after every reconnect.
    const subscribe = () => {
      void conn.invoke('SubscribeToAlert', alertId).catch(() => {});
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
      conn.off(AlertHubEvents.statusChanged, onStatus);
      conn.off(AlertHubEvents.confirmationsUpdated, onConfirmations);
      void conn.invoke('UnsubscribeFromAlert', alertId).catch(() => {});
      void release();
    };
  }, [alertId, qc]);

  return { statusPulseKey };
}
