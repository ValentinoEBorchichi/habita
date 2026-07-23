import type { AlertStatusKey, SeverityLevel } from '@/constants/badges';
import type { AlertDetailDto, AlertListItemDto, AlertStatus, Priority } from '@/types/api';

// Prioridad del backend → nivel de severidad de la UI. El backend valida Priority desde la
// Fase 8.1, pero esto es texto libre en la respuesta HTTP (sin garantía en runtime); un valor
// no reconocido cae a 'low' en vez de crashear la UI (ver también el fallback en SeverityBadge).
export function toSeverity(level: Priority): SeverityLevel {
  switch (level) {
    case 'Medium':
      return 'med';
    case 'High':
      return 'high';
    case 'Low':
    default:
      return 'low';
  }
}

// Estado del backend → clave de estado de la UI.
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

// Deriva el estado visual de la AlertCard según la alerta y el usuario.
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

// Indica si una fecha ISO está dentro de `ms` respecto a ahora.
export function isWithinMs(iso: string, ms: number): boolean {
  return Date.now() - new Date(iso).getTime() <= ms;
}

// Tiempo relativo en español, ej. "hace 5 min", "hace 2 h", "ayer".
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

// Distancia legible a partir de metros, ej. "320 m", "1,2 km".
export function formatDistance(meters: number | null | undefined): string | undefined {
  if (meters == null) return undefined;
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

// Clave de orden para la lista de autoridad: mayor prioridad y más nuevas primero.
export function urgencyScore(a: AlertListItemDto | AlertDetailDto): number {
  const levelWeight = a.priority === 'High' ? 3 : a.priority === 'Medium' ? 2 : 1;
  const statusWeight = a.status === 'Pending' ? 2 : a.status === 'InProgress' ? 1 : 0;
  return levelWeight * 10 + statusWeight;
}
