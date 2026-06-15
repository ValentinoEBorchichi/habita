import { useQuery } from '@tanstack/react-query';

import { apiClient } from '@/lib/apiClient';
import type { HealthResponse } from '@/types/api';

async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health');
  return data;
}

export function useHealthCheck() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });
}
