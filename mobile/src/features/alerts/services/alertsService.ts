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

/**
 * Alerts data access. Hits the real §11 endpoints (AlertsController, Fase 5).
 * UI → hooks (React Query) → this service → API.
 */
export const alertsService = {
  async list(filters: AlertFilters = {}): Promise<AlertListItemDto[]> {
    const { data } = await apiClient.get<AlertListItemDto[]>('/alerts', { params: filters });
    return data;
  },

  /** Paged listing (newest-first, Skip/Take server-side). Used by the authority infinite list. */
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

  /** Create an alert (any token, incl. anonymous). Returns the created detail. */
  async create(request: CreateAlertRequest): Promise<AlertDetailDto> {
    const { data } = await apiClient.post<AlertDetailDto>('/alerts', request);
    return data;
  },

  /** Soft-delete (cancel) an alert. Authorized server-side (owner/guest/authority). */
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/alerts/${id}`);
  },

  // --- Mutations (citizen: validate/follow · authority: status) -------------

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
