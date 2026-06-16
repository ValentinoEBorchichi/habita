import { Pressable, StyleSheet, View } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorTokens } from '@/theme/tokens';

import { Icon } from './Icon';
import { Typography } from './Typography';

/** Three visual families mapping the backend NotificationType set. */
export type NotificationKind = 'proximity' | 'validation' | 'system';

export interface NotificationItemProps {
  kind: NotificationKind;
  title: string;
  body: string;
  timeAgo: string;
  read?: boolean;
  onPress?: () => void;
}

const meta: Record<NotificationKind, { icon: IconKey; tone: keyof ColorTokens }> = {
  proximity: { icon: 'location', tone: 'info' },
  validation: { icon: 'confirm', tone: 'success' },
  system: { icon: 'notifications', tone: 'primary500' },
};

/** Single notification row with read state + deep-link target (Foundations §8). */
export function NotificationItem({
  kind,
  title,
  body,
  timeAgo,
  read = false,
  onPress,
}: NotificationItemProps) {
  const { colors, spacing } = useTheme();
  const { icon, tone } = meta[kind];
  const toneColor = colors[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: read ? colors.surface : colors.surfaceVar,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.md,
          opacity: pressed ? 0.95 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: toneColor + '1F' }]}>
        <Icon name={icon} size={20} color={toneColor} />
      </View>
      <View style={styles.body}>
        <Typography variant="bodyMed" numberOfLines={1}>
          {title}
        </Typography>
        <Typography variant="caption" color="secondary" numberOfLines={2}>
          {body}
        </Typography>
        <Typography variant="label" color="disabled">
          {timeAgo}
        </Typography>
      </View>
      {!read ? <View style={[styles.unread, { backgroundColor: colors.primary500 }]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  unread: { width: 10, height: 10, borderRadius: 5 },
});
