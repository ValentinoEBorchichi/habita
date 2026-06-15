/** DTOs mirrored from the backend. Extended per feature phase. */

export interface HealthResponse {
  status: string;
}

export type Role = 'Anonymous' | 'Citizen' | 'Authority';

export interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string | null;
  expiresAtUtc: string;
  tokenType: string;
  user: UserSummary;
}

export interface UserMe {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  zone: string | null;
  reputationPoints: number;
  avatarUrl: string | null;
  notificationRadiusMeters: number;
  createdAt: string;
}

/** RFC 7807 ProblemDetails returned by the backend on errors. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}
