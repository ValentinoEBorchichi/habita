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

// --- Domain enums (mirror backend §7) ----------------------------------------

/** Backend Priority (ex-DangerLevel · Camino A). UI maps to SeverityLevel (low/med/high). */
export type Priority = 'Low' | 'Medium' | 'High';

/** Backend AlertStatus. UI maps to AlertStatusKey. */
export type AlertStatus =
  | 'Pending'
  | 'Verified'
  | 'False'
  | 'InProgress'
  | 'Resolved'
  | 'Cancelled';

export type ValidationVote = 'Confirm' | 'Reject';

// --- Categories (GET /api/categories — ✅ implemented) -----------------------

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  /** Lucide icon key (see constants/icons.ts). */
  iconKey: string;
  displayOrder: number;
}

/** Category for the Authority management panel (GET /api/categories/all). Adds isActive. */
export interface CategoryAdminDto extends CategoryDto {
  isActive: boolean;
  createdAt: string;
}

/** Body for POST /api/categories (Authority). Slug is kebab-case and immutable after creation. */
export interface CreateCategoryRequest {
  name: string;
  slug: string;
  iconKey: string;
  displayOrder: number;
}

/** Body for PUT /api/categories/{id} (Authority). Slug is not editable. */
export interface UpdateCategoryRequest {
  name: string;
  iconKey: string;
  displayOrder: number;
  isActive: boolean;
}

// --- Alerts (GET /api/alerts… — backend pendiente, mock fallback en service) -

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
  /** Distance from the requesting user, when lat/lng were sent. */
  distanceMeters: number | null;
  /** Whether the current (registered) user follows this alert. */
  isFollowing: boolean;
  /** True when the alert was reported by the current user. */
  isMine: boolean;
}

export interface AlertDetailDto extends AlertListItemDto {
  reporterId: string;
  reporterDisplayName: string;
  reporterReputation: number;
  /** Whether the current user already validated (confirm/reject). */
  hasValidated: boolean;
  /** Server-computed: whether the caller may soft-delete this alert (owner/guest/authority +
   * still Pending with no validations). Drives the "Eliminar reporte" button. */
  canDelete: boolean;
}

/**
 * Payload of the `AlertStatusChanged` / `AlertConfirmationsUpdated` SignalR events (§12).
 * Mirror of the backend `AlertRealtimeStatus`. Intentionally without per-user fields — the
 * client patches these shared fields in the cache and refetches the detail to reconcile.
 */
export interface AlertRealtimeStatus {
  alertId: string;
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
  /** 1-based page for the paged listing (GET /api/alerts/paged). */
  page?: number;
  /** Page size for the paged listing (server clamps to 1..100). */
  pageSize?: number;
}

/** A page of results + paging metadata (mirror of backend PagedResult<T>). */
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Body for POST /api/alerts (mirror of backend CreateAlertRequest). */
export interface CreateAlertRequest {
  categoryId: number;
  priority: Priority;
  latitude: number;
  longitude: number;
  /** Backend requires it; the client resolves it (reverse-geocode / manual / fallback). */
  address: string;
  /** Includes the "Otro" free text. */
  description?: string | null;
  photoUrl?: string | null;
  organizationId?: number | null;
}

// --- Storage (POST /api/storage/upload-token — Firebase signed URL, Fase 6) --

export interface UploadTokenRequest {
  contentType?: string;
  fileExtension?: string;
}

export interface UploadTokenResponse {
  /** Signed URL to PUT the photo binary to. */
  uploadUrl: string;
  /** Permanent URL to store as Alert.photoUrl once the upload succeeds. */
  publicUrl: string;
  objectPath: string;
  expiresAtUtc: string;
}

// --- Stats (GET /api/stats/* — authority, ✅ implemented Fase 9) --------------

export type StatsPeriod = 'week' | 'month' | 'year';

/**
 * Numeric summary (GET /api/stats/summary). `byStatus` is a point-in-time snapshot of EVERY
 * non-cancelled alert by current status; the rest are scoped to the requested `period`.
 */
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

/** A weighted point for the map heatmap (GET /api/stats/heatmap). */
export interface HeatmapPointDto {
  latitude: number;
  longitude: number;
  weight: number;
}

/** Alert count per fauna category (GET /api/stats/by-category). */
export interface CategoryCountDto {
  categoryId: number;
  categoryName: string;
  iconKey: string;
  count: number;
}
