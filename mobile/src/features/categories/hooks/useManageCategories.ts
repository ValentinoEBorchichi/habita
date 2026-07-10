import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CreateCategoryRequest, UpdateCategoryRequest } from '@/types/api';

import { categoriesAdminService } from '../services/categoriesAdminService';

const adminKey = ['categories', 'all'] as const;

// Invalida tanto la lista de admin como la lista pública de activas.
function useInvalidateCategories() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: adminKey });
    void qc.invalidateQueries({ queryKey: ['categories'] });
  };
}

// Todas las categorías, incluidas las inactivas (panel de autoridad).
export function useAllCategories() {
  return useQuery({
    queryKey: adminKey,
    queryFn: () => categoriesAdminService.list(),
  });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (request: CreateCategoryRequest) => categoriesAdminService.create(request),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (input: { id: number; request: UpdateCategoryRequest }) =>
      categoriesAdminService.update(input.id, input.request),
    onSuccess: invalidate,
  });
}

export function useDeactivateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (id: number) => categoriesAdminService.deactivate(id),
    onSuccess: invalidate,
  });
}
