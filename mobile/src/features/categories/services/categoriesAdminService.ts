import { apiClient } from '@/lib/apiClient';
import type {
  CategoryAdminDto,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@/types/api';

// Gestión de categorías (solo autoridad). El GET público de categorías activas vive en
// useCategories; esto pega a los endpoints CRUD de autoridad.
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

  // Baja lógica (IsActive = false en el servidor).
  async deactivate(id: number): Promise<void> {
    await apiClient.delete(`/categories/${id}`);
  },
};
