import { StyleSheet, View } from 'react-native';

import type { IconKey } from '@/constants/icons';
import { useTheme } from '@/theme/ThemeProvider';

import { Card } from './Card';
import { Icon } from './Icon';
import { Typography } from './Typography';

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: IconKey;
  /** Optional delta caption, e.g. "+12% esta semana". */
  trend?: string;
  trendDirection?: 'up' | 'down' | 'flat';
  /** Override the value color (e.g. severity red for "Urgentes"). */
  valueColor?: string;
}

/** Authority dashboard KPI tile (Foundations §8 · Statistic Card). */
export function StatCard({ label, value, icon, trend, trendDirection = 'flat', valueColor }: StatCardProps) {
  const { colors } = useTheme();

  const trendColor =
    trendDirection === 'up'
      ? colors.success
      : trendDirection === 'down'
        ? colors.danger
        : colors.textSecondary;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Typography variant="caption" color="secondary">
          {label}
        </Typography>
        {icon ? <Icon name={icon} size={18} color={colors.primary500} /> : null}
      </View>
      <Typography variant="h1" colorValue={valueColor}>
        {String(value)}
      </Typography>
      {trend ? (
        <Typography variant="caption" colorValue={trendColor}>
          {trend}
        </Typography>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, minWidth: 140 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
