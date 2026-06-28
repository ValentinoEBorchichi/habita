import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Bird,
  Bookmark,
  Bug,
  Camera,
  Cat,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dog,
  Download,
  Egg,
  Feather,
  Fish,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  Map,
  MapPin,
  Milk,
  Mouse,
  PawPrint,
  Pencil,
  Phone,
  PiggyBank,
  Plus,
  Rabbit,
  Rat,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Squirrel,
  Star,
  Trash2,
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
  locate: LocateFixed,
  phone: Phone,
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
  delete: Trash2,
  close: X,
  info: Info,
  time: Clock,
  // categorías de animales (FaunaCategory.IconKey seed — §7 / Camino A).
  // Mascotas
  dog: Dog,
  cat: Cat,
  rabbit: Rabbit,
  egg: Egg, // Gallina (⚠️ fallback: no hay gallina en Lucide)
  bird: Bird,
  // Granja / ruta
  milk: Milk, // Vaca (⚠️ fallback: no hay vaca)
  'piggy-bank': PiggyBank, // Chancho (⚠️ con forma de cerdo)
  // Silvestres
  fish: Fish, // Yacaré (⚠️ fallback: animal de agua)
  rat: Rat,
  squirrel: Squirrel, // Mono carayá (⚠️ fallback)
  worm: Worm, // Serpiente (⚠️ fallback)
  mouse: Mouse, // Comadreja (⚠️ fallback)
  feather: Feather, // Ave silvestre (◑)
  turtle: Turtle,
  bug: Bug, // Insecto / Alacrán
  // Genérico / fallback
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
