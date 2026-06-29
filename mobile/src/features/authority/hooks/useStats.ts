import { useQuery } from '@tanstack/react-query';

import type { StatsPeriod } from '@/types/api';

import { statsService } from '../services/statsService';

export function useStatsSummary(period: StatsPeriod = 'week') {
  return useQuery({
    queryKey: ['stats', 'summary', period],
    queryFn: () => statsService.summary(period),
  });
}

export function useStatsHeatmap(period: StatsPeriod = 'week') {
  return useQuery({
    queryKey: ['stats', 'heatmap', period],
    queryFn: () => statsService.heatmap(period),
  });
}

export function useStatsByCategory(period: StatsPeriod = 'week') {
  return useQuery({
    queryKey: ['stats', 'by-category', period],
    queryFn: () => statsService.byCategory(period),
  });
}
