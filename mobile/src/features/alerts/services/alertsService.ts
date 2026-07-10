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

// Acceso a datos de alertas contra el AlertsController.
export const alertsService = {
  async list(filters: AlertFilters = {}): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/alerts', { params: filters });
    return data;
  },

  // Listado paginado (más nuevas primero), para el scroll infinito de autoridad.
  async listPaged(
    filters: AlertFilters,
    page: number,
    pageSize = 20,
  ): Promise<PagedResult<AlertListItemDto>> {
    const { data } = await apiClient.get<PagedResult<AlertListItemDto>>('/alerts/paged', {
      params: { ...filters, page, pageSize },
    });
    return data;
  },

  async followed(): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/alerts/followed');
    return data;
  },

  async mine(): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/alerts/mine');
    return data;
  },

  async getById(id: string): Promise<AlertDetailDto> {
    const { data } = await apiClient.get<AlertDetailDto>(`/alerts/${id}`);
    return data;
  },

  // Crea una alerta (cualquier token, incluso anónimo). Devuelve el detalle creado.
  async create(request: CreateAlertRequest): Promise<AlertDetailDto> {
    const { data } = await apiClient.post<AlertDetailDto>('/alerts', request);
    return data;
  },

  // Cancela una alerta. La autorización la valida el servidor.
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/alerts/${id}`);
  },

  async validate(id: string, vote: ValidationVote): Promise<void> {
    await apiClient.post(`/alerts/${id}/validate`, { vote });
  },

  async follow(id: string): Promise<void> {
    await apiClient.post(`/alerts/${id}/follow`);
  },

  async unfollow(id: string): Promise<void> {
    await apiClient.delete(`/alerts/${id}/follow`);
  },

  async setStatus(id: string, status: AlertStatus, internalNote?: string): Promise<void> {
    await apiClient.put(`/alerts/${id}/status`, { status, internalNote });
  },
};
