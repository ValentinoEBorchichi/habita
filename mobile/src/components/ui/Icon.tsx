import { icons, type IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

export interface IconProps {
  name: IconKey;
  size?: number;
  // Por defecto usa el color de texto primario.
  color?: string;
  strokeWidth?: number;
}

// Envoltorio sobre Lucide que resuelve un IconKey + el color del tema.
export function Icon({ name, size = 20, color, strokeWidth = 2 }: IconProps) {
  const { colors } = useTheme();
  const Glyph = icons[name];
  return (
    <Glyph size={size} color={color ?? colors.textPrimary} strokeWidth={strokeWidth} />
  );
}
