import { apiClient } from '@/lib/apiClient';
import type {
  AlertDetailDto,
  AlertFilters,
  AlertListItemDto,
  AlertStatus,
  CreateAlertRequest,
  PagedResult,
  ValidationVote,
} from '@/types/api';

// Acceso a datos de reportes contra el ReportsController.
export const alertsService = {
  async list(filters: AlertFilters = {}): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/reports', { params: filters });
    return data;
  },

  // Listado paginado (más nuevas primero), para el scroll infinito de autoridad.
  async listPaged(
    filters: AlertFilters,
    page: number,
    pageSize = 20,
  ): Promise<PagedResult<AlertListItemDto>> {
    const { data } = await apiClient.get<PagedResult<AlertListItemDto>>('/reports/paged', {
      params: { ...filters, page, pageSize },
    });
    return data;
  },

  async followed(): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/reports/followed');
    return data;
  },

  async mine(): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/reports/mine');
    return data;
  },

  async getById(id: string): Promise<AlertDetailDto> {
    const { data } = await apiClient.get<AlertDetailDto>(`/reports/${id}`);
    return data;
  },

  // Crea una alerta (cualquier token, incluso anónimo). Devuelve el detalle creado.
  async create(request: CreateAlertRequest): Promise<AlertDetailDto> {
    const { data } = await apiClient.post<AlertDetailDto>('/reports', request);
    return data;
  },

  // Cancela una alerta. La autorización la valida el servidor.
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/reports/${id}`);
  },

  async validate(id: string, vote: ValidationVote): Promise<void> {
    await apiClient.post(`/reports/${id}/validate`, { vote });
  },

  async follow(id: string): Promise<void> {
    await apiClient.post(`/reports/${id}/follow`);
  },

  async unfollow(id: string): Promise<void> {
    await apiClient.delete(`/reports/${id}/follow`);
  },

  async setStatus(id: string, status: AlertStatus, internalNote?: string): Promise<void> {
    await apiClient.put(`/reports/${id}/status`, { status, internalNote });
  },
};
