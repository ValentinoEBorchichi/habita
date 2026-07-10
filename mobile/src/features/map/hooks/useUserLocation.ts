import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

export type LocationStatus = 'loading' | 'granted' | 'denied' | 'unavailable';

export interface UserLocation {
  status: LocationStatus;
  coords: { latitude: number; longitude: number } | null;
  // Vuelve a pedir permiso + posición (para la acción "reintentar").
  retry: () => void;
}

// Resuelve la posición GPS del usuario manejando el permiso. Los estados denied/
// unavailable muestran el banner "GPS no disponible"; la app nunca se bloquea por esto.
export function useUserLocation(): UserLocation {
  const [status, setStatus] = useState<LocationStatus>('loading');
  const [coords, setCoords] = useState<UserLocation['coords']>(null);
  // retry() lo incrementa para volver a ejecutar el efecto.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status: perm } = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (perm !== 'granted') {
          setStatus('denied');
          return;
        }
        const enabled = await Location.hasServicesEnabledAsync();
        if (cancelled) return;
        if (!enabled) {
          setStatus('unavailable');
          return;
        }
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (cancelled) return;
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setStatus('granted');
      } catch {
        if (!cancelled) setStatus('unavailable');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Reintento manual: vuelve a "loading" y re-dispara el efecto.
  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  return { status, coords, retry };
}
