import type { CategoryDto } from '@/types/api';

// Agrupa las categorías por DisplayOrder: mascotas · granja/ruta · silvestres · otro.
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

// Agrupa y ordena las categorías para el selector / filtros. Descarta grupos vacíos.
export function groupCategories(categories: CategoryDto[]): CategoryGroup[] {
  const sorted = [...categories].sort((a, b) => a.displayOrder - b.displayOrder);
  return GROUP_DEFS.map((def) => ({
    key: def.key,
    label: def.label,
    // Lo que quede fuera de todos los rangos cae en "otro".
    categories: sorted.filter((c) => groupKeyFor(c.displayOrder) === def.key),
  })).filter((g) => g.categories.length > 0);
}

// Filtro de texto rápido por nombre/slug.
export function filterCategories(categories: CategoryDto[], query: string): CategoryDto[] {
  const q = query.trim().toLowerCase();
  if (!q) return categories;
  return categories.filter(
    (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
  );
}
