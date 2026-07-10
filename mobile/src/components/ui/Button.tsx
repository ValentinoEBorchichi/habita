import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
} from 'react-native';

import type { IconKey } from '@/constants/icons';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  iconLeft?: IconKey;
  iconRight?: IconKey;
  // Ícono para variant='icon'.
  icon?: IconKey;
}

const HEIGHTS: Record<ButtonSize, number> = { sm: 48, md: 52, lg: 56 };

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  icon,
  disabled,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const { colors, radius } = useTheme();
  const isDisabled = !!disabled || loading;
  const height = HEIGHTS[size];

  // Resuelve el fondo y el color de contenido según la variante.
  let bg = 'transparent';
  let fg = colors.onPrimary;
  let borderColor = 'transparent';

  switch (variant) {
    case 'primary':
      bg = colors.primary500;
      fg = colors.onPrimary;
      break;
    case 'secondary':
      bg = colors.surfaceVar;
      fg = colors.primary500;
      borderColor = colors.border;
      break;
    case 'tertiary':
      bg = 'transparent';
      fg = colors.primary500;
      break;
    case 'destructive':
      bg = colors.danger;
      fg = '#FFFFFF';
      break;
    case 'icon':
      bg = colors.surfaceVar;
      fg = colors.textPrimary;
      break;
  }

  const isIconOnly = variant === 'icon';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={isDisabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          minWidth: isIconOnly ? height : undefined,
          width: isIconOnly ? height : fullWidth ? '100%' : undefined,
          paddingHorizontal: isIconOnly ? 0 : 16,
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderRadius: isIconOnly ? radius.md : radius.md,
          opacity: isDisabled ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : isIconOnly ? (
        icon ? <Icon name={icon} size={22} color={fg} /> : null
      ) : (
        <View style={styles.content}>
          {iconLeft ? <Icon name={iconLeft} size={18} color={fg} /> : null}
          {title ? (
            <Typography variant="h3" colorValue={fg}>
              {title}
            </Typography>
          ) : null}
          {iconRight ? <Icon name={iconRight} size={18} color={fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
