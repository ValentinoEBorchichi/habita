import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';

export interface SearchBarProps extends Omit<TextInputProps, 'style'> {
  /** Opens the advanced-filters Bottom Sheet (Foundations §8 · Search Bar). */
  onFilterPress?: () => void;
  /** Number of active filters, shown as a dot/badge on the filter button. */
  activeFilters?: number;
}

export function SearchBar({
  onFilterPress,
  activeFilters = 0,
  placeholder = 'Buscar…',
  ...rest
}: SearchBarProps) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.field,
          {
            backgroundColor: colors.surfaceVar,
            borderRadius: radius.md,
            paddingHorizontal: spacing.md,
            borderColor: colors.border,
          },
        ]}
      >
        <Icon name="search" size={20} color={colors.textSecondary} />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, { color: colors.textPrimary }]}
          returnKeyType="search"
          {...rest}
        />
      </View>

      {onFilterPress ? (
        <Pressable
          onPress={onFilterPress}
          accessibilityRole="button"
          accessibilityLabel="Filtros"
          hitSlop={8}
          style={[
            styles.filterBtn,
            { backgroundColor: colors.surfaceVar, borderRadius: radius.md, borderColor: colors.border },
          ]}
        >
          <Icon name="filters" size={20} color={colors.textPrimary} />
          {activeFilters > 0 ? (
            <View style={[styles.dot, { backgroundColor: colors.primary500 }]} />
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, fontSize: 16 },
  filterBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
