import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Bird,
  Bookmark,
  Camera,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  PawPrint,
  Pencil,
  Plus,
  Rat,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Squirrel,
  Star,
  TriangleAlert,
  Turtle,
  User,
  Worm,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react-native';

/**
 * Central Lucide icon registry (agt.md §6 · Foundations §7.5).
 * Keyed by the Lucide kebab name so that FaunaCategory.IconKey strings coming
 * from the backend (`turtle`, `paw-print`, …) resolve directly.
 */
export const icons = {
  // navegación / tabs (§7.5)
  map: Map,
  alerts: TriangleAlert,
  profile: User,
  dashboard: LayoutDashboard,
  stats: BarChart3,
  // acciones
  report: Plus,
  location: MapPin,
  camera: Camera,
  gallery: ImageIcon,
  share: Share2,
  follow: Bookmark,
  confirm: CheckCircle,
  reject: XCircle,
  search: Search,
  filters: SlidersHorizontal,
  notifications: Bell,
  settings: Settings,
  back: ChevronLeft,
  forward: ChevronRight,
  warning: AlertTriangle,
  inProgress: ArrowRight,
  resolved: Check,
  export: Download,
  reputation: Star,
  logout: LogOut,
  edit: Pencil,
  close: X,
  info: Info,
  time: Clock,
  // categorías de fauna (FaunaCategory.IconKey seed — §7 modelo de datos)
  turtle: Turtle,
  squirrel: Squirrel,
  rat: Rat,
  worm: Worm,
  bird: Bird,
  'paw-print': PawPrint,
} as const satisfies Record<string, LucideIcon>;

export type IconKey = keyof typeof icons;

/** Default glyph for any unmapped/unknown fauna category key. */
export const FALLBACK_CATEGORY_ICON: IconKey = 'paw-print';

/** Resolve a FaunaCategory.IconKey (from the API) to a Lucide component. */
export function getCategoryIcon(iconKey: string | null | undefined): LucideIcon {
  return icons[resolveCategoryIconKey(iconKey)];
}

/** Narrow a raw FaunaCategory.IconKey string to a known IconKey (or fallback). */
export function resolveCategoryIconKey(iconKey: string | null | undefined): IconKey {
  if (iconKey && iconKey in icons) return iconKey as IconKey;
  return FALLBACK_CATEGORY_ICON;
}
