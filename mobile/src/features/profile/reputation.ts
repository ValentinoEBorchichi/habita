// Niveles de reputación. Los puntos se ganan con eventos del ReputationService;
// el nivel es el rango visible que se muestra en el perfil y en el reportante.

export type ReputationLevelKey = 'nuevo' | 'vecino_activo' | 'confiable' | 'referente';

export interface ReputationLevel {
  key: ReputationLevelKey;
  name: string;
  min: number;
  // Límite superior inclusivo; Infinity para el nivel máximo.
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
  // Siguiente nivel, o null si ya está en el máximo.
  next: ReputationLevel | null;
  // Progreso 0–1 desde el piso del nivel actual hasta el del siguiente.
  progress: number;
}

// Resuelve el nivel de reputación y el progreso hacia el siguiente para `points`.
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

// Nombre corto del nivel para usar en línea (ej. "Reputación: Confiable").
export function reputationLevelName(points: number): string {
  return getReputation(points).level.name;
}
