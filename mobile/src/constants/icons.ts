import {
  Bird,
  Cat,
  Dog,
  MapPin,
  Rat,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react-native';

/**
 * Central icon mapping (Lucide). Fauna categories and danger levels are
 * filled in once the backend enums are wired up; kept minimal for now.
 */
export const icons = {
  location: MapPin,
  danger: ShieldAlert,
  dog: Dog,
  cat: Cat,
  bird: Bird,
  rodent: Rat,
} satisfies Record<string, LucideIcon>;
