import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError } from '@/components/screens';
import { AlertCard, EmptyState, Skeleton, StatCard, Typography } from '@/components/ui';
import { AlertListItem } from '@/features/alerts/components/AlertListItem';
import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import { timeAgo, urgencyScore } from '@/features/alerts/mappers';
import { useStatsSummary } from '@/features/authority/hooks/useStats';
import { useAuth } from '@/features/auth/AuthProvider';
import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

export default function AuthorityDashboardScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const stats = useStatsSummary('week');
  const alerts = useAlerts({});

  const data = alerts.data ?? [];
  const urgent = [...data]
    .filter((a) => a.status === 'Pending' || a.status === 'InProgress')
    .sort((a, b) => urgencyScore(b) - urgencyScore(a))
    .slice(0, 4);

  const loading = stats.status === 'pending' || alerts.status === 'pending';
  const errored = (stats.status === 'error' || alerts.status === 'error') && !stats.data;
  const offline =
    (stats.isError && isNetworkError(stats.error)) || (alerts.isError && isNetworkError(alerts.error));
  const lastSync = stats.dataUpdatedAt ? timeAgo(new Date(stats.dataUpdatedAt).toISOString()) : undefined;

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width="60%" height={24} />
          <View style={styles.statsRow}>
            <Skeleton width="31%" height={88} />
            <Skeleton width="31%" height={88} />
            <Skeleton width="31%" height={88} />
          </View>
          <AlertCard mode="authority" state="skeleton" category="" level="low" status="activa" timeAgo="" />
          <AlertCard mode="authority" state="skeleton" category="" level="low" status="activa" timeAgo="" />
        </View>
      </SafeAreaView>
    );
  }

  if (errored && !offline) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <ScreenError error={stats.error ?? alerts.error} onRetry={() => { void stats.refetch(); void alerts.refetch(); }} />
      </SafeAreaView>
    );
  }

  const s = stats.data;
  const urgentCount = data.filter(
    (a) => a.dangerLevel === 'High' && (a.status === 'Pending' || a.status === 'InProgress'),
  ).length;
  const isEmpty = (s?.totalActive ?? 0) === 0 && urgent.length === 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        <View>
          <Typography variant="h1">Hola, {user?.displayName ?? 'autoridad'}</Typography>
          <Typography variant="body" color="secondary">
            Resumen del día
          </Typography>
        </View>

        {offline ? <OfflineNotice lastUpdated={lastSync} /> : null}

        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <StatCard label="Activas" value={s?.totalActive ?? 0} icon="alerts" />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Urgentes" value={urgentCount} icon="warning" valueColor={colors.severityHigh} />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Resueltas hoy" value={s?.resolvedToday ?? 0} icon="resolved" trend="+ hoy" trendDirection="up" />
          </View>
        </View>

        <Typography variant="h2">Alertas urgentes</Typography>

        {isEmpty ? (
          <EmptyState icon="resolved" title="Sin alertas activas ahora" message="Cuando entre un reporte, lo vas a ver acá." />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {urgent.map((a) => (
              <AlertListItem
                key={a.id}
                alert={a}
                mode="authority"
                onPress={() => router.push(`/authority/alert/${a.id}`)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCol: { flex: 1 },
});
