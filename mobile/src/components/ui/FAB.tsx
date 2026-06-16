import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface FABProps {
  icon?: IconKey;
  /** Label turns the FAB into its extended variant. */
  label?: string;
  disabled?: boolean;
  onPress?: () => void;
  /** Absolute placement helper (bottom-right by default). */
  position?: ViewStyle;
}

/** Primary report entry point (Foundations §8 · FAB — Reportar). */
export function FAB({ icon = 'report', label, disabled = false, onPress, position }: FABProps) {
  const { colors, radius } = useTheme();
  const extended = !!label;

  return (
    <View style={[styles.anchor, position]} pointerEvents="box-none">
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label ?? 'Reportar'}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: disabled ? colors.surfaceVar : colors.primary500,
            borderRadius: extended ? radius.full : radius.lg,
            paddingHorizontal: extended ? 20 : 0,
            width: extended ? undefined : 56,
            opacity: disabled ? 0.6 : pressed ? 0.9 : 1,
          },
        ]}
      >
        <Icon name={icon} size={24} color={disabled ? colors.textDisabled : colors.onPrimary} />
        {extended ? (
          <Typography variant="h3" colorValue={disabled ? colors.textDisabled : colors.onPrimary}>
            {label}
          </Typography>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: 16, bottom: 24 },
  fab: {
    height: 56,
    minWidth: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0D3826',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
});
