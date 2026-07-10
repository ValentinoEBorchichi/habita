import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import type { AlertFilters } from '@/types/api';

// Feed de alertas cercanas para el mapa. Envoltorio sobre useAlerts para que el mapa
// y la pestaña Alertas compartan la misma caché y no dupliquen la petición.
export function useNearbyAlerts(filters: AlertFilters = {}) {
  return useAlerts(filters);
}
