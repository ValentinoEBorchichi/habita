import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError } from '@/components/screens';
import { AlertCard, EmptyState, FilterChip, Typography } from '@/components/ui';
import { AlertListItem } from '@/features/alerts/components/AlertListItem';
import { useAlerts, useFollowedAlerts } from '@/features/alerts/hooks/useAlerts';
import { timeAgo } from '@/features/alerts/mappers';
import { useAuth } from '@/features/auth/AuthProvider';
import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

type Section = 'nearby' | 'followed';

export default function CitizenAlertsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { isAnonymous } = useAuth();
  const [section, setSection] = useState<Section>('nearby');

  const nearby = useAlerts({});
  const followed = useFollowedAlerts(!isAnonymous);
  const query = section === 'followed' ? followed : nearby;

  const data = query.data ?? [];
  const offline = query.isError && isNetworkError(query.error) && data.length > 0;
  const lastUpdated = query.dataUpdatedAt ? timeAgo(new Date(query.dataUpdatedAt).toISOString()) : undefined;

  const renderHeader = (
    <View style={{ gap: spacing.md }}>
      <Typography variant="h1">Reportes</Typography>
      {!isAnonymous ? (
        <View style={styles.segments}>
          <FilterChip label="Cercanas" selected={section === 'nearby'} onPress={() => setSection('nearby')} />
          <FilterChip label="Seguidas" selected={section === 'followed'} onPress={() => setSection('followed')} />
        </View>
      ) : null}
      {offline ? <OfflineNotice lastUpdated={lastUpdated} /> : null}
    </View>
  );

  // Loading: 3 AlertCard skeletons (§4.4).
  if (query.status === 'pending') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          {renderHeader}
          {[0, 1, 2].map((i) => (
            <AlertCard
              key={i}
              mode="citizen"
              state="skeleton"
              category=""
              level="low"
              status="activa"
              timeAgo=""
            />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  if (query.status === 'error' && !offline) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
        <View style={{ padding: spacing.md, gap: spacing.md }}>{renderHeader}</View>
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <FlatList
        data={data}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
        ListHeaderComponent={<View style={{ marginBottom: spacing.sm }}>{renderHeader}</View>}
        renderItem={({ item }) => (
          <AlertListItem alert={item} mode="citizen" onPress={() => router.push(`/alert/${item.id}`)} />
        )}
        ListEmptyComponent={
          section === 'followed' ? (
            <EmptyState
              icon="follow"
              title="Todavía no seguís ningún reporte"
              message="Seguí un reporte desde su detalle para recibir avisos."
              actionLabel="Ver el mapa"
              onAction={() => router.replace('/(citizen)/(tabs)')}
            />
          ) : (
            <EmptyState
              icon="alerts"
              title="Ningún reporte activo en tu zona"
              message="Cuando un vecino haga un reporte cerca tuyo, va a aparecer acá."
            />
          )
        }
        refreshing={query.isFetching && data.length > 0}
        onRefresh={() => query.refetch()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  segments: { flexDirection: 'row', gap: 8 },
});
