import { StyleSheet, View } from 'react-native';

import { severityMeta, type SeverityLevel } from '@/constants/badges';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface SeverityBadgeProps {
  level: SeverityLevel;
  size?: 'sm' | 'md';
  /** Hide the text label only when an a11y label is provided elsewhere. */
  showText?: boolean;
}

/**
 * Communicates priority with color + icon + text together (Foundations §8 /
 * regla: el color nunca va solo). Defaults to all three. Kept the internal name
 * SeverityBadge; the user-facing concept is "Prioridad" (Camino A).
 */
export function SeverityBadge({ level, size = 'md', showText = true }: SeverityBadgeProps) {
  const { colors, radius } = useTheme();
  const meta = severityMeta[level];
  const fill = colors[meta.fill];
  const fg = colors[meta.onFill];
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Prioridad ${meta.label}`}
      style={[
        styles.badge,
        {
          backgroundColor: fill,
          borderRadius: radius.full,
          paddingVertical: size === 'sm' ? 2 : 4,
          paddingHorizontal: size === 'sm' ? 6 : 10,
        },
      ]}
    >
      <Icon name={meta.icon} size={iconSize} color={fg} />
      {showText ? (
        <Typography variant="label" colorValue={fg}>
          {meta.label}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
});
