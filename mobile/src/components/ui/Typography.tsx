import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { TypeVariant } from '@/theme/tokens';

type ColorToken =
  | 'primary'
  | 'secondary'
  | 'disabled'
  | 'brand'
  | 'danger'
  | 'success'
  | 'warning'
  | 'onPrimary'
  | 'inherit';

export interface TypographyProps extends TextProps {
  variant?: TypeVariant;
  color?: ColorToken;
  /** Explicit color override (wins over `color`). */
  colorValue?: string;
  align?: TextStyle['textAlign'];
  weightOverride?: TextStyle['fontWeight'];
}

/**
 * Single text primitive — every screen renders copy through this so the type
 * scale and Plus Jakarta Sans family are applied consistently (Foundations §8).
 */
export function Typography({
  variant = 'body',
  color = 'primary',
  colorValue,
  align,
  style,
  ...rest
}: TypographyProps) {
  const { colors, font } = useTheme();

  const colorMap: Record<ColorToken, string | undefined> = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    disabled: colors.textDisabled,
    brand: colors.primary500,
    danger: colors.danger,
    success: colors.success,
    warning: colors.warning,
    onPrimary: colors.onPrimary,
    inherit: undefined,
  };

  return (
    <Text
      style={[font(variant), { color: colorValue ?? colorMap[color], textAlign: align }, style]}
      {...rest}
    />
  );
}
