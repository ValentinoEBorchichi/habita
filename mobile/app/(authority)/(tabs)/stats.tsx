import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError } from '@/components/screens';
import { Button, Card, EmptyState, FilterChip, Icon, Skeleton, Typography, useToast } from '@/components/ui';
import { useStatsSummary } from '@/features/authority/hooks/useStats';
import type { StatsPeriod, StatsSummaryDto } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const PERIODS: { key: StatsPeriod; label: string }[] = [
  { key: 'week', label: 'Semana' },
  { key: 'month', label: 'Mes' },
  { key: 'year', label: 'Año' },
];

export default function AuthorityStatsScreen() {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const [period, setPeriod] = useState<StatsPeriod>('week');
  const query = useStatsSummary(period);

  const exportPdf = () =>
    toast.show({
      tone: 'danger',
      message: 'No se pudo exportar el PDF.',
      actionLabel: 'Reintentar',
      onAction: exportPdf,
    });

  const header = (
    <View style={{ gap: spacing.md }}>
      <Typography variant="h1">Estadísticas</Typography>
      <View style={styles.chips}>
        {PERIODS.map((p) => (
          <FilterChip key={p.key} label={p.label} selected={period === p.key} onPress={() => setPeriod(p.key)} />
        ))}
      </View>
    </View>
  );

  if (query.status === 'pending') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          {header}
          <Skeleton width="100%" height={140} radius={16} />
          <Skeleton width="100%" height={120} radius={16} />
          <Skeleton width="100%" height={120} radius={16} />
        </View>
      </SafeAreaView>
    );
  }

  if (query.status === 'error') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md }}>{header}</View>
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      </SafeAreaView>
    );
  }

  const s = query.data;
  const isEmpty = s.totalActive === 0 && s.byCategory.length === 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
        {header}

        {isEmpty ? (
          <EmptyState icon="stats" title="Sin alertas en este período" message="Probá con otro rango de tiempo." />
        ) : (
          <>
            <Heatmap data={s} />
            <BarChart title="Alertas por tipo de fauna" data={s.byCategory.map((c) => ({ label: c.categoryName, value: c.count }))} />
            <BarChart
              title="Alertas por hora"
              data={s.byHour.filter((h) => h.count > 0).map((h) => ({ label: `${h.hour}h`, value: h.count }))}
            />
            <Button title="Exportar PDF" variant="secondary" iconLeft="export" onPress={exportPdf} fullWidth />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Heatmap placeholder: severity-tinted cells (real heatmap = later phase). */
function Heatmap({ data }: { data: StatsSummaryDto }) {
  const { colors, radius, spacing } = useTheme();
  const cells = data.byHour;
  const max = Math.max(1, ...cells.map((c) => c.count));

  return (
    <Card>
      <View style={styles.cardHead}>
        <Icon name="map" size={18} color={colors.primary500} />
        <Typography variant="h3">Mapa de calor (actividad por hora)</Typography>
      </View>
      <View style={[styles.heatGrid, { marginTop: spacing.sm }]}>
        {cells.map((c) => {
          const intensity = c.count / max;
          return (
            <View
              key={c.hour}
              style={[
                styles.heatCell,
                {
                  borderRadius: radius.sm,
                  backgroundColor: colors.severityHigh,
                  opacity: 0.15 + intensity * 0.85,
                },
              ]}
            />
          );
        })}
      </View>
    </Card>
  );
}

function BarChart({ title, data }: { title: string; data: { label: string; value: number }[] }) {
  const { colors, radius, spacing } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <Card>
      <Typography variant="h3">{title}</Typography>
      <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
        {data.map((d) => (
          <View key={d.label} style={styles.barRow}>
            <Typography variant="caption" color="secondary" style={styles.barLabel} numberOfLines={1}>
              {d.label}
            </Typography>
            <View style={[styles.barTrack, { backgroundColor: colors.surfaceVar, borderRadius: radius.full }]}>
              <View
                style={{
                  width: `${(d.value / max) * 100}%`,
                  height: '100%',
                  backgroundColor: colors.primary500,
                  borderRadius: radius.full,
                }}
              />
            </View>
            <Typography variant="caption" style={styles.barValue}>
              {d.value}
            </Typography>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  chips: { flexDirection: 'row', gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  heatCell: { width: 24, height: 24 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 64 },
  barTrack: { flex: 1, height: 12, overflow: 'hidden' },
  barValue: { width: 24, textAlign: 'right' },
});
