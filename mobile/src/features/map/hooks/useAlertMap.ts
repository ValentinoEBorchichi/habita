import { useMemo } from 'react';
import type { Region } from 'react-native-maps';

import type { SeverityLevel } from '@/constants/badges';
import { isWithinMs, toSeverity } from '@/features/alerts/mappers';
import type { AlertListItemDto } from '@/types/api';

export interface AlertMarker {
  id: string;
  coordinate: { latitude: number; longitude: number };
  /** Maps to the traffic-light colors (§6) in the marker pin. */
  severity: SeverityLevel;
  /** Created ≤ recentWindowMs ago → pulsing halo. */
  isRecent: boolean;
  /** Reported by the current user → highlighted pin. */
  isMine: boolean;
}

export interface AlertMapState {
  region: Region;
  markers: AlertMarker[];
}

/** Resistencia, Chaco — fallback center when there's no GPS and no alerts (§1). */
export const DEFAULT_REGION: Region = {
  latitude: -27.4514,
  longitude: -58.9867,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export interface UseAlertMapInput {
  alerts: AlertListItemDto[];
  userCoords: { latitude: number; longitude: number } | null;
  /** Pulse window for "recent" markers. Default 60s (§ task). */
  recentWindowMs?: number;
}

/**
 * Pure derivation (no network): turns the alert list + the user position into
 * map view-models (markers + initial region). The map and list keep sharing the
 * same query cache via {@link useNearbyAlerts}.
 */
export function useAlertMap({ alerts, userCoords, recentWindowMs = 60_000 }: UseAlertMapInput): AlertMapState {
  return useMemo(() => {
    const markers: AlertMarker[] = alerts.map((a) => ({
      id: a.id,
      coordinate: { latitude: a.latitude, longitude: a.longitude },
      severity: toSeverity(a.priority),
      isRecent: isWithinMs(a.createdAt, recentWindowMs),
      isMine: a.isMine,
    }));

    // Prefer the user's position; otherwise center on the alerts; else Resistencia.
    let region = DEFAULT_REGION;
    if (userCoords) {
      region = { ...userCoords, latitudeDelta: 0.04, longitudeDelta: 0.04 };
    } else if (markers.length > 0) {
      const lat = markers.reduce((s, m) => s + m.coordinate.latitude, 0) / markers.length;
      const lng = markers.reduce((s, m) => s + m.coordinate.longitude, 0) / markers.length;
      region = { latitude: lat, longitude: lng, latitudeDelta: 0.06, longitudeDelta: 0.06 };
    }

    return { region, markers };
  }, [alerts, userCoords, recentWindowMs]);
}
