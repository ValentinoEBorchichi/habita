import { Pressable, StyleSheet, View } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorTokens } from '@/theme/tokens';

import { Icon } from './Icon';
import { Typography } from './Typography';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

export interface BannerProps {
  tone?: BannerTone;
  title: string;
  message?: string;
  icon?: IconKey;
  onClose?: () => void;
}

function toneColor(tone: BannerTone, colors: ColorTokens): string {
  switch (tone) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'danger':
      return colors.danger;
    default:
      return colors.info;
  }
}

const defaultIcon: Record<BannerTone, IconKey> = {
  info: 'info',
  success: 'confirm',
  warning: 'warning',
  danger: 'reject',
};

/** Inline contextual message (offline/GPS/permissions — §4.4). */
export function Banner({ tone = 'info', title, message, icon, onClose }: BannerProps) {
  const { colors, radius, spacing } = useTheme();
  const color = toneColor(tone, colors);

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: color + '14',
          borderColor: color + '40',
          borderRadius: radius.md,
          padding: spacing.md,
        },
      ]}
    >
      <Icon name={icon ?? defaultIcon[tone]} size={20} color={color} />
      <View style={styles.body}>
        <Typography variant="bodyMed">{title}</Typography>
        {message ? (
          <Typography variant="caption" color="secondary">
            {message}
          </Typography>
        ) : null}
      </View>
      {onClose ? (
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Cerrar">
          <Icon name="close" size={18} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 1 },
  body: { flex: 1, gap: 2 },
});
