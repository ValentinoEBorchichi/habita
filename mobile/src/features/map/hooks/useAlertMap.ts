import { useMemo } from 'react';
import type { Region } from 'react-native-maps';

import type { SeverityLevel } from '@/constants/badges';
import { isWithinMs, toSeverity } from '@/features/alerts/mappers';
import type { AlertListItemDto } from '@/types/api';

export interface AlertMarker {
  id: string;
  coordinate: { latitude: number; longitude: number };
  severity: SeverityLevel;
  // Creada hace ≤ recentWindowMs: halo pulsante.
  isRecent: boolean;
  // Reportada por el usuario actual: pin resaltado.
  isMine: boolean;
}

export interface AlertMapState {
  region: Region;
  markers: AlertMarker[];
}

// Resistencia, Chaco: centro por defecto cuando no hay GPS ni alertas.
export const DEFAULT_REGION: Region = {
  latitude: -27.4514,
  longitude: -58.9867,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export interface UseAlertMapInput {
  alerts: AlertListItemDto[];
  userCoords: { latitude: number; longitude: number } | null;
  // Ventana de tiempo para considerar un marcador "reciente".
  recentWindowMs?: number;
}

// Derivación pura (sin red): convierte la lista de alertas y la posición del usuario
// en modelos de vista del mapa (marcadores + región inicial).
export function useAlertMap({ alerts, userCoords, recentWindowMs = 60_000 }: UseAlertMapInput): AlertMapState {
  return useMemo(() => {
    const markers: AlertMarker[] = alerts.map((a) => ({
      id: a.id,
      coordinate: { latitude: a.latitude, longitude: a.longitude },
      severity: toSeverity(a.priority),
      isRecent: isWithinMs(a.createdAt, recentWindowMs),
      isMine: a.isMine,
    }));

    // Prioriza la posición del usuario; si no, centra en las alertas; si no, Resistencia.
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
