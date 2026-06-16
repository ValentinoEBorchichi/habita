import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export interface CardProps extends ViewProps {
  /** Adds a soft greenish elevation (Foundations §7.4). */
  elevated?: boolean;
  padded?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Generic surface container. Tappable when `onPress` is provided. */
export function Card({
  elevated = true,
  padded = true,
  onPress,
  style,
  children,
  ...rest
}: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: padded ? spacing.md : 0,
  };

  const shadow: ViewStyle = elevated
    ? {
        shadowColor: '#0D3826',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      }
    : {};

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [base, shadow, { opacity: pressed ? 0.96 : 1 }, style]}
        accessibilityRole="button"
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[base, shadow, style]} {...rest}>
      {children}
    </View>
  );
}
