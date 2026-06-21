import type {
  AlertDetailDto,
  AlertListItemDto,
  CategoryDto,
  StatsSummaryDto,
} from '@/types/api';

/**
 * Dev-only fixtures used by the services when the real alerts/stats endpoints
 * respond 404 (not implemented yet — agt.md §11).
 *
 * TODO(Fase 4+): delete this module once AlertsController / StatsController ship.
 */

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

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

export const MOCK_ALERTS: AlertListItemDto[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    categoryId: 1,
    categoryName: 'Yacaré',
    categoryIconKey: 'paw-print',
    priority: 'High',
    status: 'Pending',
    latitude: -27.4512,
    longitude: -58.9866,
    address: 'Av. 9 de Julio 1200, Resistencia',
    description: 'Yacaré de gran tamaño cruzando la avenida cerca de la plaza.',
    photoUrl: 'https://images.unsplash.com/photo-1581852017103-68ac65514cf7?w=400',
    confirmationsCount: 4,
    falseCount: 0,
    createdAt: minutesAgo(8),
    updatedAt: minutesAgo(8),
    distanceMeters: 320,
    isFollowing: false,
    isMine: false,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    categoryId: 5,
    categoryName: 'Serpiente',
    categoryIconKey: 'worm',
    priority: 'Medium',
    status: 'Verified',
    latitude: -27.4601,
    longitude: -58.9842,
    address: 'Calle French 450, Resistencia',
    description: 'Serpiente en el patio de una vivienda.',
    photoUrl: null,
    confirmationsCount: 3,
    falseCount: 0,
    createdAt: minutesAgo(95),
    updatedAt: minutesAgo(30),
    distanceMeters: 1240,
    isFollowing: true,
    isMine: false,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    categoryId: 3,
    categoryName: 'Ave',
    categoryIconKey: 'bird',
    priority: 'Low',
    status: 'InProgress',
    latitude: -27.4555,
    longitude: -58.9901,
    address: 'Parque 2 de Febrero, Resistencia',
    description: 'Ave herida cerca del lago.',
    photoUrl: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?w=400',
    confirmationsCount: 2,
    falseCount: 0,
    createdAt: minutesAgo(180),
    updatedAt: minutesAgo(20),
    distanceMeters: 2100,
    isFollowing: false,
    isMine: true,
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    categoryId: 2,
    categoryName: 'Tortuga',
    categoryIconKey: 'turtle',
    priority: 'Low',
    status: 'Resolved',
    latitude: -27.4489,
    longitude: -58.9799,
    address: 'Barrio Güiraldes, Resistencia',
    description: 'Tortuga reubicada por Zoonosis.',
    photoUrl: null,
    confirmationsCount: 5,
    falseCount: 0,
    createdAt: minutesAgo(1500),
    updatedAt: minutesAgo(600),
    distanceMeters: 3400,
    isFollowing: false,
    isMine: true,
  },
];

export function mockAlertDetail(id: string): AlertDetailDto | null {
  const base = MOCK_ALERTS.find((a) => a.id === id) ?? MOCK_ALERTS[0];
  if (!base) return null;
  return {
    ...base,
    id,
    reporterId: 'mock-reporter',
    reporterDisplayName: base.isMine ? 'Vos' : 'Vecino de Resistencia',
    reporterReputation: 85,
    hasValidated: false,
  };
}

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
