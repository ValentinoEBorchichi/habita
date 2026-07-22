import { useQuery } from '@tanstack/react-query';

import { geocodeService } from '../services/geocodeService';

// Resuelve el texto de búsqueda a coordenadas cuando no matcheó ninguna categoría. `enabled`
// lo decide el caller: solo se dispara cuando ya se descartó la categoría, para no gastar
// cuota de la API en cada tecla. `null` en `data` significa "no se encontró el lugar" (no es
// un error: el backend nunca tira por esto).
export function useGeocodeSearch(query: string, enabled: boolean) {
  return useQuery({
    queryKey: ['geocode', query],
    queryFn: () => geocodeService.search(query),
    enabled: enabled && query.length > 0,
    staleTime: 5 * 60_000,
  });
}
