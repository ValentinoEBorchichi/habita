import { apiClient } from '@/lib/apiClient';
import type { GeocodeResult } from '@/types/api';

export const geocodeService = {
  // Resuelve texto libre (zona/dirección) a coordenadas. El backend nunca tira error por esto:
  // sin resultado devuelve 204, que acá se traduce a null.
  async search(query: string): Promise<GeocodeResult | null> {
    const { data, status } = await apiClient.get<GeocodeResult>('/geocode', { params: { query } });
    return status === 204 ? null : data;
  },
};
