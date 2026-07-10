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
  // Texto opcional de variación, ej. "+12% esta semana".
  trend?: string;
  trendDirection?: 'up' | 'down' | 'flat';
  // Color del valor (ej. rojo de severidad para "Urgentes").
  valueColor?: string;
}

// Tarjeta de KPI del panel de autoridad.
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
  card: { flex: 1, gap: 4 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
