import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/apiClient';
import { isNotImplemented } from '@/lib/network';
import type { CategoryDto } from '@/types/api';

import { MOCK_CATEGORIES } from '../../alerts/mocks';

// Categorías de todos los módulos, mezcladas (GET /api/categories) — cada una trae su
// moduleId, filtrar/agrupar por módulo es responsabilidad del que las consume. El mock es
// solo un respaldo de último recurso si el backend no responde en esta ruta.
async function fetchCategories(): Promise<CategoryDto[]> {
  try {
    const { data } = await apiClient.get<CategoryDto[]>('/categories');
    return data;
  } catch (error) {
    if (isNotImplemented(error)) return MOCK_CATEGORIES;
    throw error;
  }
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
    staleTime: 5 * 60_000, // las categorías cambian poco
  });
}
