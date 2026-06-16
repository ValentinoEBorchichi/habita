import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

export type LocationStatus = 'loading' | 'granted' | 'denied' | 'unavailable';

export interface UserLocation {
  status: LocationStatus;
  coords: { latitude: number; longitude: number } | null;
  /** Re-request permission + position (used by the "reintentar" action). */
  retry: () => void;
}

/**
 * Resolves the user's GPS position with contextual permission handling (§5.1).
 * `denied`/`unavailable` drive the "GPS no disponible" banner on the map (§4.4);
 * the app never blocks on it.
 */
export function useUserLocation(): UserLocation {
  const [status, setStatus] = useState<LocationStatus>('loading');
  const [coords, setCoords] = useState<UserLocation['coords']>(null);
  // Bumped by retry() to re-run the resolve effect.
  const [attempt, setAttempt] = useState(0);

  // Async work lives inline in the effect (setState only in awaited callbacks),
  // matching the AuthProvider bootstrap pattern.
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

  // User-initiated retry: reset to loading and re-trigger the effect.
  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  return { status, coords, retry };
}
