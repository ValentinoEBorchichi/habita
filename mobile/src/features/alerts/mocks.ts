import type { CategoryDto } from '@/types/api';

// Lista de categorías de respaldo por si falla GET /api/categories (ya implementado,
// así que casi nunca se usa). Cubre los 4 grupos de Fauna para que el selector agrupado
// funcione; no incluye Baches (es solo la red de seguridad de un módulo, no de todos).
export const MOCK_CATEGORIES: CategoryDto[] = [
  // mascotas
  { id: 7, name: 'Perro', slug: 'perro', iconKey: 'dog', displayOrder: 10, moduleId: 1 },
  { id: 8, name: 'Gato', slug: 'gato', iconKey: 'cat', displayOrder: 11, moduleId: 1 },
  // granja
  { id: 12, name: 'Caballo', slug: 'caballo', iconKey: 'paw-print', displayOrder: 20, moduleId: 1 },
  { id: 13, name: 'Vaca', slug: 'vaca', iconKey: 'milk', displayOrder: 21, moduleId: 1 },
  // silvestres
  { id: 1, name: 'Yacaré', slug: 'yacare', iconKey: 'fish', displayOrder: 30, moduleId: 1 },
  { id: 4, name: 'Serpiente', slug: 'serpiente', iconKey: 'worm', displayOrder: 33, moduleId: 1 },
  { id: 5, name: 'Ave silvestre', slug: 'ave-silvestre', iconKey: 'feather', displayOrder: 37, moduleId: 1 },
  { id: 20, name: 'Tortuga', slug: 'tortuga', iconKey: 'turtle', displayOrder: 38, moduleId: 1 },
  // otro
  { id: 6, name: 'Otro', slug: 'otro', iconKey: 'paw-print', displayOrder: 90, moduleId: 1 },
];
