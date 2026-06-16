import { icons, type IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

export interface IconProps {
  name: IconKey;
  size?: number;
  /** Defaults to the primary text color (currentColor behaviour, §7.5). */
  color?: string;
  strokeWidth?: number;
}

/** Thin wrapper over Lucide that resolves an IconKey + theme color. */
export function Icon({ name, size = 20, color, strokeWidth = 2 }: IconProps) {
  const { colors } = useTheme();
  const Glyph = icons[name];
  return (
    <Glyph size={size} color={color ?? colors.textPrimary} strokeWidth={strokeWidth} />
  );
}
