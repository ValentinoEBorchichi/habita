import { apiClient } from '@/lib/apiClient';
import type { UserMe } from '@/types/api';

export interface UpdateProfileInput {
  displayName?: string;
  zone?: string | null;
  notificationRadiusMeters?: number;
  avatarUrl?: string | null;
}

/**
 * Profile data access. GET /api/users/me is ✅ implemented; PUT /api/users/me
 * is pending (agt.md §11 / Fase 2 bitácora) and will 404 until it ships.
 */
export const profileService = {
  me(): Promise<UserMe> {
    return apiClient.get<UserMe>('/users/me').then((r) => r.data);
  },

  update(input: UpdateProfileInput): Promise<UserMe> {
    return apiClient.put<UserMe>('/users/me', input).then((r) => r.data);
  },
};
