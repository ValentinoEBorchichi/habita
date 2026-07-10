import type { CategoryDto } from '@/types/api';

// Lista de categorías de respaldo por si falla GET /api/categories (ya implementado,
// así que casi nunca se usa). Cubre los 4 grupos para que el selector agrupado funcione.
export const MOCK_CATEGORIES: CategoryDto[] = [
  // mascotas
  { id: 7, name: 'Perro', slug: 'perro', iconKey: 'dog', displayOrder: 10 },
  { id: 8, name: 'Gato', slug: 'gato', iconKey: 'cat', displayOrder: 11 },
  // granja
  { id: 12, name: 'Caballo', slug: 'caballo', iconKey: 'paw-print', displayOrder: 20 },
  { id: 13, name: 'Vaca', slug: 'vaca', iconKey: 'milk', displayOrder: 21 },
  // silvestres
  { id: 1, name: 'Yacaré', slug: 'yacare', iconKey: 'fish', displayOrder: 30 },
  { id: 4, name: 'Serpiente', slug: 'serpiente', iconKey: 'worm', displayOrder: 33 },
  { id: 5, name: 'Ave silvestre', slug: 'ave-silvestre', iconKey: 'feather', displayOrder: 37 },
  { id: 20, name: 'Tortuga', slug: 'tortuga', iconKey: 'turtle', displayOrder: 38 },
  // otro
  { id: 6, name: 'Otro', slug: 'otro', iconKey: 'paw-print', displayOrder: 90 },
];
