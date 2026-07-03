import type { IconKey } from './icons';

/** Priority levels (mirrors backend Priority: Low/Medium/High). Same traffic-light. */
export type SeverityLevel = 'low' | 'med' | 'high';

/** Alert lifecycle (UI labels in voseo; maps to backend AlertStatus). */
export type AlertStatusKey =
  | 'activa'
  | 'verificada'
  | 'en_camino'
  | 'resuelta'
  | 'falsa'
  | 'cancelada';

export interface SeverityMeta {
  label: string;
  icon: IconKey;
  /** color token keys resolved against the active theme */
  fill: 'severityLow' | 'severityMed' | 'severityHigh';
  onFill: 'onSeverityLow' | 'onSeverityMed' | 'onSeverityHigh';
}

// Color + ícono + texto siempre (regla: el color nunca va solo).
export const severityMeta: Record<SeverityLevel, SeverityMeta> = {
  low: { label: 'Bajo', icon: 'info', fill: 'severityLow', onFill: 'onSeverityLow' },
  med: { label: 'Medio', icon: 'warning', fill: 'severityMed', onFill: 'onSeverityMed' },
  high: { label: 'Alto', icon: 'alerts', fill: 'severityHigh', onFill: 'onSeverityHigh' },
};

export interface StatusMeta {
  label: string;
  icon: IconKey;
  /** semantic color token used for the tinted fill + text */
  tone: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}

export const statusMeta: Record<AlertStatusKey, StatusMeta> = {
  activa: { label: 'Activa', icon: 'time', tone: 'warning' },
  verificada: { label: 'Verificada', icon: 'confirm', tone: 'success' },
  en_camino: { label: 'En camino', icon: 'inProgress', tone: 'info' },
  resuelta: { label: 'Resuelta', icon: 'resolved', tone: 'success' },
  falsa: { label: 'Falsa', icon: 'reject', tone: 'danger' },
  cancelada: { label: 'Cancelada', icon: 'close', tone: 'neutral' },
};
