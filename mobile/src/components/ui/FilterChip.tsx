import { Pressable, StyleSheet } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  icon?: IconKey;
  /** Shows an X to clear this filter (Foundations §8 · Filter Chips). */
  onClear?: () => void;
  onPress?: () => void;
}

export function FilterChip({ label, selected = false, icon, onClear, onPress }: FilterChipProps) {
  const { colors, radius } = useTheme();

  const bg = selected ? colors.primary500 : colors.surfaceVar;
  const fg = selected ? colors.onPrimary : colors.textPrimary;
  const borderColor = selected ? colors.primary500 : colors.border;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={6}
      style={[
        styles.chip,
        { backgroundColor: bg, borderColor, borderRadius: radius.full },
      ]}
    >
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Typography variant="bodyMed" colorValue={fg}>
        {label}
      </Typography>
      {selected && onClear ? (
        <Pressable onPress={onClear} hitSlop={8} accessibilityLabel={`Quitar ${label}`}>
          <Icon name="close" size={14} color={fg} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
