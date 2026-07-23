import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError } from '@/components/screens';
import { AlertCard, Banner, BottomSheet, Button, EmptyState, Skeleton, StatCard, Typography } from '@/components/ui';
import { AlertListItem } from '@/features/alerts/components/AlertListItem';
import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import { timeAgo, urgencyScore } from '@/features/alerts/mappers';
import { useStatsSummary } from '@/features/authority/hooks/useStats';
import { useAuth } from '@/features/auth/AuthProvider';
import { DEFAULT_REGION } from '@/features/map/hooks/useAlertMap';
import { useMapRealtime } from '@/features/map/hooks/useMapRealtime';
import { useUserLocation } from '@/features/map/hooks/useUserLocation';
import { usePushRegistration } from '@/features/notifications/PushRegistrationProvider';
import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

export default function AuthorityDashboardScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { user, signOut } = useAuth();
  const push = usePushRegistration();
  const location = useUserLocation();
  const [accountOpen, setAccountOpen] = useState(false);
  const stats = useStatsSummary('week');
  const alerts = useAlerts({});

  // Mapa/Alertas en vivo dependían de que la pestaña Mapa estuviera montada para recibir
  // NewReportNearby/ReportStatusChanged (misma caché de alertKeys.all) — el Panel no tenía
  // ninguna suscripción propia, y las stats ninguna en absoluto. Mismo patrón que ya usa
  // AuthorityMapScreen (Fase 7.1); onRealtimeEvent además invalida ['stats'] en cada evento.
  const areaCoords = useMemo(
    () =>
      location.coords ?? {
        latitude: DEFAULT_REGION.latitude,
        longitude: DEFAULT_REGION.longitude,
      },
    [location.coords],
  );
  useMapRealtime(areaCoords, () => {
    void qc.invalidateQueries({ queryKey: ['stats'] });
  });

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
  const isEmpty = (s?.totalActive ?? 0) === 0 && urgent.length === 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Typography variant="h1">Hola, {user?.displayName ?? 'autoridad'}</Typography>
            <Typography variant="body" color="secondary">
              Resumen del día
            </Typography>
          </View>
          <Button
            variant="icon"
            icon="notifications"
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Notificaciones"
          />
          <Button
            variant="icon"
            icon="settings"
            onPress={() => setAccountOpen(true)}
            accessibilityLabel="Cuenta y ajustes"
          />
        </View>

        {push.status === 'denied' ? (
          <Banner
            tone="warning"
            icon="notifications"
            title="Notificaciones desactivadas"
            message="Podés perderte reportes urgentes cerca tuyo. Activalos desde los ajustes del sistema."
          />
        ) : null}

        {offline ? <OfflineNotice lastUpdated={lastSync} /> : null}

        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <StatCard label="Activas" value={s?.totalActive ?? 0} icon="alerts" />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Urgentes" value={s?.urgent ?? 0} icon="warning" valueColor={colors.severityHigh} />
          </View>
          <View style={styles.statCol}>
            <StatCard label="Resueltas" value={s?.resolvedInPeriod ?? 0} icon="resolved" trend="semana" trendDirection="up" />
          </View>
        </View>

        <Typography variant="h2">Reportes urgentes</Typography>

        {isEmpty ? (
          <EmptyState icon="resolved" title="Sin reportes activos ahora" message="Cuando entre un reporte, lo vas a ver acá." />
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

      <BottomSheet
        visible={accountOpen}
        onClose={() => setAccountOpen(false)}
        title="Cuenta"
        heightRatio={0.42}
      >
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.xs }}>
            <Typography variant="h3">{user?.displayName ?? 'Organismo'}</Typography>
            {user?.email ? (
              <Typography variant="body" color="secondary">
                {user.email}
              </Typography>
            ) : null}
          </View>

          <Button
            title="Gestionar categorías"
            variant="secondary"
            iconLeft="settings"
            fullWidth
            onPress={() => {
              setAccountOpen(false);
              router.push('/authority/categories');
            }}
          />

          <Button
            title="Cerrar sesión"
            variant="destructive"
            iconLeft="logout"
            fullWidth
            onPress={() => {
              setAccountOpen(false);
              void signOut();
            }}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCol: { flex: 1 },
});
