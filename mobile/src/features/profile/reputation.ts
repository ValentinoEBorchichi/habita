/**
 * Reputation levels (F14 · wireframe §3.4). Points are earned via
 * ReputationService events (+10/+15/+5/−5/−3); the level is the visible tier
 * shown in the profile and on the alert reporter.
 */

export type ReputationLevelKey = 'nuevo' | 'vecino_activo' | 'confiable' | 'referente';

export interface ReputationLevel {
  key: ReputationLevelKey;
  name: string;
  min: number;
  /** Inclusive upper bound; Infinity for the top tier. */
  max: number;
  description: string;
}

export const REPUTATION_LEVELS: ReputationLevel[] = [
  { key: 'nuevo', name: 'Nuevo', min: 0, max: 30, description: 'Usuario recién incorporado, aún sin historial verificado.' },
  { key: 'vecino_activo', name: 'Vecino activo', min: 31, max: 80, description: 'Participación constante con reportes válidos.' },
  { key: 'confiable', name: 'Confiable', min: 81, max: 150, description: 'Alta tasa de aciertos, referencia para validaciones.' },
  { key: 'referente', name: 'Referente', min: 151, max: Infinity, description: 'Máximo nivel. Su reputación pondera más en validaciones.' },
];

export interface ReputationStatus {
  points: number;
  level: ReputationLevel;
  /** Next tier, or null when already at the top (Referente). */
  next: ReputationLevel | null;
  /** 0–1 progress from the current tier's floor to the next tier's floor. */
  progress: number;
}

/** Resolve the reputation tier + progress toward the next tier for `points`. */
export function getReputation(points: number): ReputationStatus {
  const safe = Number.isFinite(points) ? Math.max(0, points) : 0;
  const index = REPUTATION_LEVELS.findIndex((l) => safe >= l.min && safe <= l.max);
  const level = REPUTATION_LEVELS[index] ?? REPUTATION_LEVELS[0];
  const next = REPUTATION_LEVELS[index + 1] ?? null;

  const progress = next
    ? Math.min(1, Math.max(0, (safe - level.min) / (next.min - level.min)))
    : 1;

  return { points: safe, level, next, progress };
}

/** Short tier name for inline use (e.g. "Reputación: Confiable"). */
export function reputationLevelName(points: number): string {
  return getReputation(points).level.name;
}
