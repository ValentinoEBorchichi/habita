import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { apiClient, getAccessToken } from '@/lib/apiClient';
import { env } from '@/lib/env';
import type { CategoryCountDto, HeatmapPointDto, StatsPeriod, StatsSummaryDto } from '@/types/api';

/** Authority analytics (GET /api/stats/*). Authority-only on the backend (§9). */
export const statsService = {
  async summary(period: StatsPeriod = 'week'): Promise<StatsSummaryDto> {
    const { data } = await apiClient.get<StatsSummaryDto>('/stats/summary', { params: { period } });
    return data;
  },

  async heatmap(period: StatsPeriod = 'week'): Promise<HeatmapPointDto[]> {
    const { data } = await apiClient.get<HeatmapPointDto[]>('/stats/heatmap', { params: { period } });
    return data;
  },

  async byCategory(period: StatsPeriod = 'week'): Promise<CategoryCountDto[]> {
    const { data } = await apiClient.get<CategoryCountDto[]>('/stats/by-category', { params: { period } });
    return data;
  },

  /**
   * Downloads the period report PDF and opens the native share sheet so the authority can
   * save/share it. Uses FileSystem.downloadAsync (streams straight to a file with the auth
   * header) rather than buffering the binary in JS. Throws on a non-2xx status.
   */
  async exportPdf(period: StatsPeriod = 'week'): Promise<void> {
    const token = await getAccessToken();
    const url = `${env.apiUrl}/api/stats/export?period=${period}`;
    const fileUri = `${FileSystem.cacheDirectory}habita-stats-${period}.pdf`;

    const result = await FileSystem.downloadAsync(url, fileUri, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Stats export failed (${result.status})`);
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(result.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Exportar estadísticas',
        UTI: 'com.adobe.pdf',
      });
    }
  },
};
