import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UserMe } from '@/types/api';

import { profileService, type UpdateProfileInput } from '../services/profileService';

export const profileKeys = {
  me: ['profile', 'me'] as const,
};

// Perfil del usuario actual (GET /api/users/me).
export function useProfile(enabled = true) {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => profileService.me(),
    enabled,
  });
}

// Actualiza el perfil (PUT /api/users/me).
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => profileService.update(input),
    onSuccess: (updated: UserMe) => {
      qc.setQueryData(profileKeys.me, updated);
    },
  });
}
