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

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
  // Extensions de ProblemDetails serializadas como propiedades planas (no anidadas). Hoy solo
  // la usa el rechazo de foto antifraude: "NoGps" | "StaleTimestamp".
  reason?: string;
}

export type Priority = 'Low' | 'Medium' | 'High';

export type AlertStatus =
  | 'Pending'
  | 'Verified'
  | 'False'
  | 'InProgress'
  | 'Resolved'
  | 'Cancelled';

export type ValidationVote = 'Confirm' | 'Reject';

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  iconKey: string;
  displayOrder: number;
  moduleId: number;
}

export interface CategoryAdminDto extends CategoryDto {
  isActive: boolean;
  createdAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  iconKey: string;
  displayOrder: number;
  moduleId: number;
}

export interface UpdateCategoryRequest {
  name: string;
  iconKey: string;
  displayOrder: number;
  isActive: boolean;
}

// Módulo de la plataforma (Bloque D): Fauna urbana, Baches y calzada. Catálogo global.
export interface ModuleDto {
  id: number;
  key: string;
  name: string;
  displayOrder: number;
}

export interface AlertListItemDto {
  id: string;
  categoryId: number;
  categoryName: string;
  categoryIconKey: string;
  priority: Priority;
  status: AlertStatus;
  latitude: number;
  longitude: number;
  address: string;
  description: string | null;
  photoUrl: string | null;
  confirmationsCount: number;
  falseCount: number;
  createdAt: string;
  updatedAt: string;
  distanceMeters: number | null;
  isFollowing: boolean;
  isMine: boolean;
}

export interface AlertDetailDto extends AlertListItemDto {
  reporterId: string;
  reporterDisplayName: string;
  reporterReputation: number;
  hasValidated: boolean;
  canDelete: boolean;
}

export interface AlertRealtimeStatus {
  reportId: string;
  status: AlertStatus;
  confirmationsCount: number;
  falseCount: number;
  updatedAt: string;
}

export interface AlertFilters {
  lat?: number;
  lng?: number;
  radius?: number;
  categoryId?: number;
  priority?: Priority;
  status?: AlertStatus;
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateAlertRequest {
  categoryId: number;
  priority: Priority;
  latitude: number;
  longitude: number;
  address: string;
  description?: string | null;
  photoUrl?: string | null;
  organizationId?: number | null;
}

export interface UploadTokenRequest {
  contentType?: string;
  fileExtension?: string;
}

export interface UploadTokenResponse {
  uploadUrl: string;
  publicUrl: string;
  objectPath: string;
  expiresAtUtc: string;
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
}

export type StatsPeriod = 'week' | 'month' | 'year';

export interface StatsSummaryDto {
  period: StatsPeriod;
  totalActive: number;
  urgent: number;
  resolvedInPeriod: number;
  newInPeriod: number;
  byStatus: {
    pending: number;
    verified: number;
    inProgress: number;
    resolved: number;
    false: number;
  };
}

export interface HeatmapPointDto {
  latitude: number;
  longitude: number;
  weight: number;
}

export interface CategoryCountDto {
  categoryId: number;
  categoryName: string;
  iconKey: string;
  count: number;
}

export type NotificationTypeDto =
  | 'ReportStatusChanged'
  | 'NewReportNearby'
  | 'ReportConfirmed'
  | 'ReportResolved'
  | 'ReputationChanged';

export interface NotificationDto {
  id: string;
  type: NotificationTypeDto;
  reportId: string | null;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
