import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError } from '@/components/screens';
import { Button, Card, EmptyState, FilterChip, Icon, Skeleton, StatCard, Typography, useToast } from '@/components/ui';
import { StatsHeatmap } from '@/features/authority/components/StatsHeatmap';
import { useStatsByCategory, useStatsHeatmap, useStatsSummary } from '@/features/authority/hooks/useStats';
import { statsService } from '@/features/authority/services/statsService';
import type { CategoryCountDto, StatsPeriod } from '@/types/api';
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
  const [exporting, setExporting] = useState(false);

  const summary = useStatsSummary(period);
  const heatmap = useStatsHeatmap(period);
  const byCategory = useStatsByCategory(period);

  const exportPdf = async () => {
    setExporting(true);
    try {
      await statsService.exportPdf(period);
    } catch {
      toast.show({
        tone: 'danger',
        message: 'No se pudo exportar el PDF.',
        actionLabel: 'Reintentar',
        onAction: () => void exportPdf(),
      });
    } finally {
      setExporting(false);
    }
  };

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

  // Cargando: skeleton gobernado por la query del resumen principal.
  if (summary.status === 'pending') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          {header}
          <View style={styles.statsRow}>
            <Skeleton width="31%" height={88} radius={16} />
            <Skeleton width="31%" height={88} radius={16} />
            <Skeleton width="31%" height={88} radius={16} />
          </View>
          <Skeleton width="100%" height={220} radius={16} />
          <Skeleton width="100%" height={140} radius={16} />
        </View>
      </SafeAreaView>
    );
  }

  if (summary.status === 'error') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md }}>{header}</View>
        <ScreenError error={summary.error} onRetry={() => void summary.refetch()} />
      </SafeAreaView>
    );
  }

  const s = summary.data;
  const isEmpty = s.totalActive === 0 && s.newInPeriod === 0 && s.resolvedInPeriod === 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.lg }}>
        {header}

        {/* Tarjetas resumen: siempre visibles (estado de la operación). */}
        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <StatCard label="Activas" value={s.totalActive} icon="alerts" />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Urgentes" value={s.urgent} icon="warning" valueColor={colors.severityHigh} />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Resueltas" value={s.resolvedInPeriod} icon="resolved" trend="período" trendDirection="up" />
          </View>
        </View>

        {isEmpty ? (
          <EmptyState icon="stats" title="Sin alertas en este período" message="Probá con otro rango de tiempo." />
        ) : (
          <>
            <HeatmapCard query={heatmap} />
            <CategoryChartCard query={byCategory} />
          </>
        )}

        <Button
          title="Exportar PDF"
          variant="secondary"
          iconLeft="export"
          onPress={() => void exportPdf()}
          loading={exporting}
          disabled={exporting}
          fullWidth
        />
      </ScrollView>
    </SafeAreaView>
  );
}

// Sección del mapa de calor, con su propio manejo de carga/vacío (query independiente).
function HeatmapCard({ query }: { query: ReturnType<typeof useStatsHeatmap> }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <Card>
      <View style={styles.cardHead}>
        <Icon name="map" size={18} color={colors.primary500} />
        <Typography variant="h3">Mapa de calor (zonas con más reportes)</Typography>
      </View>
      <View style={{ marginTop: spacing.sm }}>
        {query.status === 'pending' ? (
          <Skeleton width="100%" height={220} radius={radius.lg} />
        ) : query.status === 'error' ? (
          <Typography variant="caption" color="secondary">
            No se pudo cargar el mapa de calor.
          </Typography>
        ) : query.data.length === 0 ? (
          <Typography variant="caption" color="secondary">
            Sin reportes activos para mostrar en el mapa.
          </Typography>
        ) : (
          <StatsHeatmap points={query.data} />
        )}
      </View>
    </Card>
  );
}

// Gráfico de barras por categoría de fauna (Views simples, sin librería de gráficos).
function CategoryChartCard({ query }: { query: ReturnType<typeof useStatsByCategory> }) {
  const { spacing } = useTheme();
  return (
    <Card>
      <Typography variant="h3">Alertas por tipo de fauna</Typography>
      <View style={{ marginTop: spacing.sm }}>
        {query.status === 'pending' ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton width="100%" height={16} />
            <Skeleton width="80%" height={16} />
            <Skeleton width="60%" height={16} />
          </View>
        ) : query.status === 'error' ? (
          <Typography variant="caption" color="secondary">
            No se pudo cargar el conteo por categoría.
          </Typography>
        ) : query.data.length === 0 ? (
          <Typography variant="caption" color="secondary">
            Sin datos por categoría en este período.
          </Typography>
        ) : (
          <CategoryBars data={query.data} />
        )}
      </View>
    </Card>
  );
}

function CategoryBars({ data }: { data: CategoryCountDto[] }) {
  const { colors, radius, spacing } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <View style={{ gap: spacing.sm }}>
      {data.map((d) => (
        <View key={d.categoryId} style={styles.barRow}>
          <Typography variant="caption" color="secondary" style={styles.barLabel} numberOfLines={1}>
            {d.categoryName}
          </Typography>
          <View style={[styles.barTrack, { backgroundColor: colors.surfaceVar, borderRadius: radius.full }]}>
            <View
              style={{
                width: `${(d.count / max) * 100}%`,
                height: '100%',
                backgroundColor: colors.primary500,
                borderRadius: radius.full,
              }}
            />
          </View>
          <Typography variant="caption" style={styles.barValue}>
            {d.count}
          </Typography>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  chips: { flexDirection: 'row', gap: 8 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCol: { flex: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 80 },
  barTrack: { flex: 1, height: 12, overflow: 'hidden' },
  barValue: { width: 24, textAlign: 'right' },
});
