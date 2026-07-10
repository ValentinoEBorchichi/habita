import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from '../ui/Icon';
import { Typography } from '../ui/Typography';

export interface ScreenHeaderProps {
  title: string;
  // Muestra la flecha de volver (por defecto true).
  showBack?: boolean;
  // Acción opcional a la derecha (ej. compartir, editar).
  actionIcon?: IconKey;
  onAction?: () => void;
  actionLabel?: string;
}

// Barra superior para pantallas de detalle. El botón volver usa expo-router.
export function ScreenHeader({
  title,
  showBack = true,
  actionIcon,
  onAction,
  actionLabel,
}: ScreenHeaderProps) {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderBottomColor: colors.border, paddingHorizontal: spacing.sm },
      ]}
    >
      <View style={styles.side}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={styles.iconBtn}
          >
            <Icon name="back" size={24} color={colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>

      <Typography variant="h3" numberOfLines={1} style={styles.title}>
        {title}
      </Typography>

      <View style={[styles.side, styles.alignEnd]}>
        {actionIcon && onAction ? (
          <Pressable
            onPress={onAction}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={actionLabel ?? 'Acción'}
            style={styles.iconBtn}
          >
            <Icon name={actionIcon} size={22} color={colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  side: { width: MIN_TOUCH_TARGET, justifyContent: 'center' },
  alignEnd: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
  iconBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
