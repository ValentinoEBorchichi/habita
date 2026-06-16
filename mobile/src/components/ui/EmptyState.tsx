import { StyleSheet, View } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Icon } from './Icon';
import { Typography } from './Typography';

export interface EmptyStateProps {
  icon?: IconKey;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Empty / no-results placeholder (Foundations §4.4 states). */
export function EmptyState({ icon = 'alerts', title, message, actionLabel, onAction }: EmptyStateProps) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.container, { padding: spacing.xl }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceVar }]}>
        <Icon name={icon} size={32} color={colors.textSecondary} />
      </View>
      <Typography variant="h3" align="center">
        {title}
      </Typography>
      {message ? (
        <Typography variant="body" color="secondary" align="center">
          {message}
        </Typography>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.sm }}>
          <Button title={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
});
