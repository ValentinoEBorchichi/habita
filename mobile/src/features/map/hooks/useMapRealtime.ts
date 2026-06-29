import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { alertKeys } from '@/features/alerts/hooks/useAlerts';
import {
  AlertHubEvents,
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

/**
 * Live map feed: subscribes to the proximity group for `coords` and feeds the SAME `alertKeys.list`
 * caches the queries use (no parallel state). A new High-priority alert is prepended (dedup by id,
 * same pattern as the optimistic create); a status change invalidates the lists so markers recolor
 * (Verified) or drop (False/Resolved/Cancelled). Mount it next to `useNearbyAlerts` on the map.
 */
export function useMapRealtime(coords: MapRealtimeCoords | null | undefined): void {
  const qc = useQueryClient();
  const latitude = coords?.latitude;
  const longitude = coords?.longitude;

  useEffect(() => {
    if (latitude == null || longitude == null) return;
    let active = true;
    const conn = getSignalrConnection();

    const onNew = (item: AlertListItemDto) => {
      if (!active) return;
      qc.setQueriesData<AlertListItemDto[]>(
        { predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes('list') },
        (old) => {
          if (!old || old.some((a) => a.id === item.id)) return old; // dedup
          return [item, ...old];
        },
      );
    };

    const onStatus = (_payload: AlertRealtimeStatus) => {
      if (!active) return;
      // Status transitions (not mere confirmations) are infrequent; reconcile the lists so the
      // marker recolors or disappears. Cancelled/False/Resolved are filtered out server-side.
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    };

    conn.on(AlertHubEvents.newAlertNearby, onNew);
    conn.on(AlertHubEvents.statusChanged, onStatus);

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
      conn.off(AlertHubEvents.newAlertNearby, onNew);
      conn.off(AlertHubEvents.statusChanged, onStatus);
      void conn.invoke('UnsubscribeFromArea', latitude, longitude).catch(() => {});
      void release();
    };
  }, [latitude, longitude, qc]);
}
