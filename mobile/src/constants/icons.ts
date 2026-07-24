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
  Cone,
  Construction,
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
  Road,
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

// Registro de íconos Lucide, indexado por el nombre kebab que envía el backend.
export const icons = {
  // navegación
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
  // categorías de animales (mascotas)
  dog: Dog,
  cat: Cat,
  rabbit: Rabbit,
  egg: Egg, // Gallina
  bird: Bird,
  // granja
  milk: Milk, // Vaca
  'piggy-bank': PiggyBank, // Chancho
  // silvestres
  fish: Fish, // Yacaré
  rat: Rat,
  squirrel: Squirrel, // Mono carayá
  worm: Worm, // Serpiente
  mouse: Mouse, // Comadreja
  feather: Feather, // Ave silvestre
  turtle: Turtle,
  bug: Bug, // Insecto / Alacrán
  // genérico
  'paw-print': PawPrint,
  // categorías de baches (Bloque D)
  cone: Cone, // Bache pequeño
  construction: Construction, // Bache grande
  road: Road, // Hundimiento de calzada
} as const satisfies Record<string, LucideIcon>;

export type IconKey = keyof typeof icons;

export const FALLBACK_CATEGORY_ICON: IconKey = 'paw-print';

export function getCategoryIcon(iconKey: string | null | undefined): LucideIcon {
  return icons[resolveCategoryIconKey(iconKey)];
}

export function resolveCategoryIconKey(iconKey: string | null | undefined): IconKey {
  if (iconKey && iconKey in icons) return iconKey as IconKey;
  return FALLBACK_CATEGORY_ICON;
}
