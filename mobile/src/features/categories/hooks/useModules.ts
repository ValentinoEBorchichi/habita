import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/apiClient';
import type { ModuleDto } from '@/types/api';

// Módulos activos de la plataforma (GET /api/modules), para el selector de módulo de crear
// reporte, los filtros del mapa y el ABM de categorías.
async function fetchModules(): Promise<ModuleDto[]> {
  const { data } = await apiClient.get<ModuleDto[]>('/modules');
  return data;
}

export function useModules() {
  return useQuery({
    queryKey: ['modules'],
    queryFn: fetchModules,
    staleTime: 5 * 60_000, // los módulos cambian poco
  });
}
