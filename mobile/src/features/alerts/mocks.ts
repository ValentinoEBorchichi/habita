import type { CategoryDto } from '@/types/api';

/**
 * The ONLY remaining dev fixture, and an inert one: MOCK_CATEGORIES is a 404 safety net for
 * GET /api/categories, which is already implemented — so it never actually fires. Every other
 * screen now reads real data (alert fixtures removed in Fase 5 · §16; MOCK_STATS removed in
 * Fase 9 once StatsController shipped).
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
