import { useQuery } from '@tanstack/react-query';

import type { StatsPeriod } from '@/types/api';

import { statsService } from '../services/statsService';

export function useStatsSummary(period: StatsPeriod = 'week') {
  return useQuery({
    queryKey: ['stats', 'summary', period],
    queryFn: () => statsService.summary(period),
  });
}
