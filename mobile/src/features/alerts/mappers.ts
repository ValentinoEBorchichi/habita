import type { AlertStatusKey, SeverityLevel } from '@/constants/badges';
import type { AlertDetailDto, AlertListItemDto, AlertStatus, Priority } from '@/types/api';

/** Backend Priority → UI severity level (same traffic-light). */
export function toSeverity(level: Priority): SeverityLevel {
  switch (level) {
    case 'Low':
      return 'low';
    case 'Medium':
      return 'med';
    case 'High':
      return 'high';
  }
}

/** Backend AlertStatus → UI status key (voseo labels live in constants/badges). */
export function toStatusKey(status: AlertStatus): AlertStatusKey {
  switch (status) {
    case 'Pending':
      return 'activa';
    case 'Verified':
      return 'verificada';
    case 'InProgress':
      return 'en_camino';
    case 'Resolved':
      return 'resuelta';
    case 'False':
      return 'falsa';
    case 'Cancelled':
      return 'cancelada';
  }
}

/** AlertCard `state` derived from the alert + viewer context. */
export function toCardState(
  alert: AlertListItemDto,
  opts: { recentThresholdMin?: number } = {},
): 'normal' | 'reciente' | 'propia' | 'resuelta' {
  if (alert.status === 'Resolved' || alert.status === 'False') return 'resuelta';
  if (alert.isMine) return 'propia';
  const threshold = opts.recentThresholdMin ?? 15;
  if (minutesSince(alert.createdAt) <= threshold) return 'reciente';
  return 'normal';
}

function minutesSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 60000;
}

/** Whether an ISO timestamp is within `ms` of now (e.g. recent map markers ≤60s). */
export function isWithinMs(iso: string, ms: number): boolean {
  return Date.now() - new Date(iso).getTime() <= ms;
}

/** Relative time in voseo Spanish, e.g. "hace 5 min", "hace 2 h", "ayer". */
export function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.floor(minutesSince(iso)));
  if (mins < 1) return 'recién';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ayer';
  return `hace ${days} días`;
}

/** Human distance from meters, e.g. "320 m", "1,2 km". */
export function formatDistance(meters: number | null | undefined): string | undefined {
  if (meters == null) return undefined;
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

/** Sort key for the authority list: higher priority + newer first. */
export function urgencyScore(a: AlertListItemDto | AlertDetailDto): number {
  const levelWeight = a.priority === 'High' ? 3 : a.priority === 'Medium' ? 2 : 1;
  const statusWeight = a.status === 'Pending' ? 2 : a.status === 'InProgress' ? 1 : 0;
  return levelWeight * 10 + statusWeight;
}
