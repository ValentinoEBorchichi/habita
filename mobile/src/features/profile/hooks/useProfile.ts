import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UserMe } from '@/types/api';

import { profileService, type UpdateProfileInput } from '../services/profileService';

export const profileKeys = {
  me: ['profile', 'me'] as const,
};

/** Current user profile (real GET /api/users/me). */
export function useProfile(enabled = true) {
  return useQuery({
    queryKey: profileKeys.me,
    queryFn: () => profileService.me(),
    enabled,
  });
}

/** PUT /api/users/me — pending backend; surfaces error state until it ships. */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => profileService.update(input),
    onSuccess: (updated: UserMe) => {
      qc.setQueryData(profileKeys.me, updated);
    },
  });
}
