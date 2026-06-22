import type { CategoryDto, StatsSummaryDto } from '@/types/api';

/**
 * Dev-only fixtures still used while the remaining endpoints are pending:
 * - MOCK_CATEGORIES: safety net for GET /api/categories (already implemented).
 * - MOCK_STATS: fallback for the stats screens until StatsController ships (Fase 9).
 *
 * The alert fixtures were removed once AlertsController shipped (Fase 5 · §16).
 * TODO(Fase 9): delete MOCK_STATS and this module once StatsController ships.
 */

/**
 * Fallback category list (real source is GET /api/categories). Mirrors a slice of
 * the Camino A seed across the 4 DisplayOrder groups so the grouped selector works
 * even on the dev fallback.
 */
export const MOCK_CATEGORIES: CategoryDto[] = [
  // mascotas (10s)
  { id: 7, name: 'Perro', slug: 'perro', iconKey: 'dog', displayOrder: 10 },
  { id: 8, name: 'Gato', slug: 'gato', iconKey: 'cat', displayOrder: 11 },
  // granja / ruta (20s)
  { id: 12, name: 'Caballo', slug: 'caballo', iconKey: 'paw-print', displayOrder: 20 },
  { id: 13, name: 'Vaca', slug: 'vaca', iconKey: 'milk', displayOrder: 21 },
  // silvestres (30s-40s)
  { id: 1, name: 'Yacaré', slug: 'yacare', iconKey: 'fish', displayOrder: 30 },
  { id: 4, name: 'Serpiente', slug: 'serpiente', iconKey: 'worm', displayOrder: 33 },
  { id: 5, name: 'Ave silvestre', slug: 'ave-silvestre', iconKey: 'feather', displayOrder: 37 },
  { id: 20, name: 'Tortuga', slug: 'tortuga', iconKey: 'turtle', displayOrder: 38 },
  // otro (90)
  { id: 6, name: 'Otro', slug: 'otro', iconKey: 'paw-print', displayOrder: 90 },
];

export const MOCK_STATS: StatsSummaryDto = {
  date: new Date().toISOString(),
  totalActive: 12,
  pending: 5,
  inProgress: 3,
  resolvedToday: 4,
  newToday: 7,
  byLevel: { low: 4, med: 5, high: 3 },
  byCategory: [
    { categoryName: 'Yacaré', count: 5 },
    { categoryName: 'Serpiente', count: 3 },
    { categoryName: 'Ave', count: 2 },
    { categoryName: 'Tortuga', count: 2 },
  ],
  byHour: Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: h >= 6 && h <= 20 ? Math.round(Math.abs(Math.sin(h)) * 6) : 0,
  })),
};
