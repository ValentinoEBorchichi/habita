import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import type { AlertFilters } from '@/types/api';

/**
 * Nearby alerts feed for the map. Thin wrapper over {@link useAlerts} so the map
 * and the Alerts tab share a single cache entry (`alertKeys.list`) — no duplicate
 * fetch. This is also the single place to wire the SignalR live feed in Fase 7.
 *
 * UI → hooks (TanStack Query) → services → API.
 */
export function useNearbyAlerts(filters: AlertFilters = {}) {
  return useAlerts(filters);
}
