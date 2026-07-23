import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError, ScreenHeader } from '@/components/screens';
import { AlertCard, EmptyState, FilterChip } from '@/components/ui';
import { AlertListItem } from '@/features/alerts/components/AlertListItem';
import { useMyAlerts } from '@/features/alerts/hooks/useAlerts';
import { timeAgo } from '@/features/alerts/mappers';
import { isNetworkError } from '@/lib/network';
import type { AlertStatus } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

type Filter = 'all' | 'active' | 'resolved' | 'false';

const matches: Record<Filter, (s: AlertStatus) => boolean> = {
  all: () => true,
  active: (s) => s === 'Pending' || s === 'Verified' || s === 'InProgress',
  resolved: (s) => s === 'Resolved',
  false: (s) => s === 'False',
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'active', label: 'Activas' },
  { key: 'resolved', label: 'Resueltas' },
  { key: 'false', label: 'Falsas' },
];

export default function HistoryScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useMyAlerts();

  const all = query.data ?? [];
  const data = all.filter((a) => matches[filter](a.status));
  const offline = query.isError && isNetworkError(query.error) && all.length > 0;
  const lastUpdated = query.dataUpdatedAt ? timeAgo(new Date(query.dataUpdatedAt).toISOString()) : undefined;

  const header = (
    <View style={{ gap: spacing.sm, marginBottom: spacing.sm }}>
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <FilterChip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>
      {offline ? <OfflineNotice lastUpdated={lastUpdated} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <ScreenHeader title="Mis reportes" />

      {query.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          {[0, 1, 2].map((i) => (
            <AlertCard key={i} mode="citizen" state="skeleton" category="" level="low" status="activa" timeAgo="" />
          ))}
        </View>
      ) : query.status === 'error' && !offline ? (
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <AlertListItem alert={item} mode="citizen" onPress={() => router.push(`/alert/${item.id}`)} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="report"
              title="Todavía no hiciste reportes"
              message="Cuando hagas un reporte, vas a poder seguirlo desde acá."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
