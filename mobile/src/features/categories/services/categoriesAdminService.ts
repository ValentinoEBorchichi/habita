import { apiClient } from '@/lib/apiClient';
import type {
  CategoryAdminDto,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@/types/api';

/**
 * Category management (Authority only). The public GET /categories (active list) lives in
 * useCategories; these hit the Authority CRUD endpoints (AlertsController → CategoriesController).
 */
export const categoriesAdminService = {
  async list(): Promise<CategoryAdminDto[]> {
    const { data } = await apiClient.get<CategoryAdminDto[]>('/categories/all');
    return data;
  },

  async create(request: CreateCategoryRequest): Promise<CategoryAdminDto> {
    const { data } = await apiClient.post<CategoryAdminDto>('/categories', request);
    return data;
  },

  async update(id: number, request: UpdateCategoryRequest): Promise<CategoryAdminDto> {
    const { data } = await apiClient.put<CategoryAdminDto>(`/categories/${id}`, request);
    return data;
  },

  /** Logical delete (IsActive = false server-side). */
  async deactivate(id: number): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },
};
