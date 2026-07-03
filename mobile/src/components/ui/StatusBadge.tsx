import { StyleSheet, View } from 'react-native';

import { statusMeta, type AlertStatusKey, type StatusMeta } from '@/constants/badges';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorTokens } from '@/theme/tokens';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface StatusBadgeProps {
  status: AlertStatusKey;
  size?: 'sm' | 'md';
}

function toneColor(tone: StatusMeta['tone'], colors: ColorTokens): string {
  switch (tone) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'danger':
      return colors.danger;
    case 'info':
      return colors.info;
    default:
      return colors.textSecondary;
  }
}

/** Lifecycle state of an alert with a tinted fill + icon + text (Foundations §8). */
export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const { colors, radius } = useTheme();
  const meta = statusMeta[status];
  // Defensive: an unknown/unmapped status (e.g. a new backend state the client doesn't know yet)
  // must never crash a render. Render nothing rather than dereference an undefined meta.
  if (!meta) return null;
  const tone = toneColor(meta.tone, colors);
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Estado: ${meta.label}`}
      style={[
        styles.badge,
        {
          backgroundColor: tone + '1F', // ~12% tint over surface
          borderColor: tone + '4D',
          borderRadius: radius.full,
          paddingVertical: size === 'sm' ? 2 : 4,
          paddingHorizontal: size === 'sm' ? 6 : 10,
        },
      ]}
    >
      <Icon name={meta.icon} size={iconSize} color={tone} />
      <Typography variant="label" colorValue={tone}>
        {meta.label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
});
