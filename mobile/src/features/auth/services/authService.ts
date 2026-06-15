import { apiClient } from '@/lib/apiClient';
import type { AuthResponse, UserMe } from '@/types/api';

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  zone?: string;
}

export const authService = {
  guest(): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/guest').then((r) => r.data);
  },

  register(input: SignUpInput): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>('/auth/register', input).then((r) => r.data);
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return apiClient
      .post<AuthResponse>('/auth/login', { email, password })
      .then((r) => r.data);
  },

  refresh(refreshToken: string): Promise<AuthResponse> {
    return apiClient
      .post<AuthResponse>('/auth/refresh', { refreshToken })
      .then((r) => r.data);
  },

  forgotPassword(email: string): Promise<void> {
    return apiClient.post('/auth/forgot-password', { email }).then(() => undefined);
  },

  resetPassword(email: string, token: string, newPassword: string): Promise<void> {
    return apiClient
      .post('/auth/reset-password', { email, token, newPassword })
      .then(() => undefined);
  },

  me(): Promise<UserMe> {
    return apiClient.get<UserMe>('/users/me').then((r) => r.data);
  },
};
