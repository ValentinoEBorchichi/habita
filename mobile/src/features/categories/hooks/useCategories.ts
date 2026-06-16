import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/apiClient';
import { isNotImplemented } from '@/lib/network';
import type { CategoryDto } from '@/types/api';

import { MOCK_CATEGORIES } from '../../alerts/mocks';

/**
 * Fauna categories — real endpoint (GET /api/categories ✅). The mock is only a
 * last-resort fallback if the backend is unreachable on this route.
 */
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
    staleTime: 5 * 60_000, // categories rarely change
  });
}
