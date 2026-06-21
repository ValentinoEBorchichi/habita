import { apiClient } from '@/lib/apiClient';
import { isNotImplemented } from '@/lib/network';
import type {
  AlertDetailDto,
  AlertFilters,
  AlertListItemDto,
  AlertStatus,
  ValidationVote,
} from '@/types/api';

import { mockAlertDetail, MOCK_ALERTS } from '../mocks';

/**
 * Alerts data access. Calls the real §11 endpoints; while AlertsController is
 * still pending it falls back to dev fixtures on a 404/501 so the screens are
 * navigable with data. Network errors propagate (drives the offline state).
 *
 * TODO(Fase 4+): drop every `catch (isNotImplemented)` fallback once the
 * backend ships AlertsController.
 */
export const alertsService = {
  async list(filters: AlertFilters = {}): Promise<AlertListItemDto[]> {
    try {
      const { data } = await apiClient.get<AlertListItemDto[]>('/alerts', { params: filters });
      return data;
    } catch (error) {
      if (isNotImplemented(error)) return filterMock(filters);
      throw error;
    }
  },

  async followed(): Promise<AlertListItemDto[]> {
    try {
      const { data } = await apiClient.get<AlertListItemDto[]>('/alerts/followed');
      return data;
    } catch (error) {
      if (isNotImplemented(error)) return MOCK_ALERTS.filter((a) => a.isFollowing);
      throw error;
    }
  },

  async mine(): Promise<AlertListItemDto[]> {
    try {
      const { data } = await apiClient.get<AlertListItemDto[]>('/alerts/mine');
      return data;
    } catch (error) {
      if (isNotImplemented(error)) return MOCK_ALERTS.filter((a) => a.isMine);
      throw error;
    }
  },

  async getById(id: string): Promise<AlertDetailDto> {
    try {
      const { data } = await apiClient.get<AlertDetailDto>(`/alerts/${id}`);
      return data;
    } catch (error) {
      if (isNotImplemented(error)) {
        const mock = mockAlertDetail(id);
        if (mock) return mock;
      }
      throw error;
    }
  },

  // --- Mutations (citizen: validate/follow · authority: status) -------------
  // Logic stays minimal in this phase; create-alert is Fase 6.

  async validate(id: string, vote: ValidationVote): Promise<void> {
    await apiClient.post(`/alerts/${id}/validate`, { vote });
  },

  async follow(id: string): Promise<void> {
    await apiClient.post(`/alerts/${id}/follow`);
  },

  async setStatus(id: string, status: AlertStatus, internalNote?: string): Promise<void> {
    await apiClient.put(`/alerts/${id}/status`, { status, internalNote });
  },
};

function filterMock(filters: AlertFilters): AlertListItemDto[] {
  return MOCK_ALERTS.filter((a) => {
    if (filters.categoryId && a.categoryId !== filters.categoryId) return false;
    if (filters.priority && a.priority !== filters.priority) return false;
    if (filters.status && a.status !== filters.status) return false;
    return true;
  });
}
