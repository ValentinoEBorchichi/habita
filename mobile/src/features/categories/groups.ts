import type { CategoryDto } from '@/types/api';

/**
 * Visual grouping of the closed category list by DisplayOrder (Camino A):
 * mascotas (10s) · granja/ruta (20s) · silvestres (30s-80s) · otro (90+).
 * The user never types an animal name — these come from GET /api/categories.
 */
export type CategoryGroupKey = 'mascotas' | 'granja' | 'silvestres' | 'otro';

export interface CategoryGroup {
  key: CategoryGroupKey;
  label: string;
  categories: CategoryDto[];
}

const GROUP_DEFS: { key: CategoryGroupKey; label: string; min: number; max: number }[] = [
  { key: 'mascotas', label: 'Mascotas', min: 10, max: 19 },
  { key: 'granja', label: 'Granja / ruta', min: 20, max: 29 },
  { key: 'silvestres', label: 'Silvestres', min: 30, max: 89 },
  { key: 'otro', label: 'Otro', min: 90, max: Number.POSITIVE_INFINITY },
];

function groupKeyFor(displayOrder: number): CategoryGroupKey {
  return GROUP_DEFS.find((g) => displayOrder >= g.min && displayOrder <= g.max)?.key ?? 'otro';
}

/** Group + sort categories for the selector / filters. Empty groups are dropped. */
export function groupCategories(categories: CategoryDto[]): CategoryGroup[] {
  const sorted = [...categories].sort((a, b) => a.displayOrder - b.displayOrder);
  return GROUP_DEFS.map((def) => ({
    key: def.key,
    label: def.label,
    // Anything outside every defined range falls back into "otro".
    categories: sorted.filter((c) => groupKeyFor(c.displayOrder) === def.key),
  })).filter((g) => g.categories.length > 0);
}

/** Quick text filter over name/slug (selector búsqueda rápida). */
export function filterCategories(categories: CategoryDto[], query: string): CategoryDto[] {
  const q = query.trim().toLowerCase();
  if (!q) return categories;
  return categories.filter(
    (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
  );
}
