import { apiClient } from '@/lib/apiClient';
import type { UserMe } from '@/types/api';

export interface UpdateProfileInput {
  displayName?: string;
  zone?: string | null;
  notificationRadiusMeters?: number;
  avatarUrl?: string | null;
}

// Acceso a datos del perfil.
export const profileService = {
  me(): Promise<UserMe> {
    return apiClient.get<UserMe>('/users/me').then((r) => r.data);
  },

  update(input: UpdateProfileInput): Promise<UserMe> {
    return apiClient.put<UserMe>('/users/me', input).then((r) => r.data);
  },
};
