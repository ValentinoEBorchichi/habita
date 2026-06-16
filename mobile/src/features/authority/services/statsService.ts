import { apiClient } from '@/lib/apiClient';
import { isNotImplemented } from '@/lib/network';
import type { StatsPeriod, StatsSummaryDto } from '@/types/api';

import { MOCK_STATS } from '../../alerts/mocks';

/**
 * Authority analytics. Real endpoint is GET /api/stats/summary (pendiente);
 * falls back to fixtures on 404 so the dashboard/stats screens render.
 *
 * TODO(Fase 4+): remove the mock fallback once StatsController ships.
 */
export const statsService = {
  async summary(period: StatsPeriod = 'week'): Promise<StatsSummaryDto> {
    try {
      const { data } = await apiClient.get<StatsSummaryDto>('/stats/summary', {
        params: { period },
      });
      return data;
    } catch (error) {
      if (isNotImplemented(error)) return MOCK_STATS;
      throw error;
    }
  },
};
