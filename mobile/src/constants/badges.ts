import type { IconKey } from './icons';

// Niveles de prioridad (equivalen a Low/Medium/High del backend).
export type SeverityLevel = 'low' | 'med' | 'high';

// Ciclo de vida de la alerta (etiquetas de la UI; mapea a AlertStatus del backend).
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
  // claves de color que se resuelven contra el tema activo
  fill: 'severityLow' | 'severityMed' | 'severityHigh';
  onFill: 'onSeverityLow' | 'onSeverityMed' | 'onSeverityHigh';
}

// Color + ícono + texto siempre (el color nunca va solo).
export const severityMeta: Record<SeverityLevel, SeverityMeta> = {
  low: { label: 'Bajo', icon: 'info', fill: 'severityLow', onFill: 'onSeverityLow' },
  med: { label: 'Medio', icon: 'warning', fill: 'severityMed', onFill: 'onSeverityMed' },
  high: { label: 'Alto', icon: 'alerts', fill: 'severityHigh', onFill: 'onSeverityHigh' },
};

export interface StatusMeta {
  label: string;
  icon: IconKey;
  // color semántico usado para el fondo tenue y el texto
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
