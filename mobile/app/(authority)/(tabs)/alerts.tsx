import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineNotice, ScreenError } from '@/components/screens';
import { AlertCard, BottomSheet, Button, EmptyState, FilterChip, SearchBar, Typography } from '@/components/ui';
import { AlertListItem } from '@/features/alerts/components/AlertListItem';
import { useInfiniteAlerts } from '@/features/alerts/hooks/useAlerts';
import { timeAgo } from '@/features/alerts/mappers';
import { isNetworkError } from '@/lib/network';
import type { AlertFilters, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

const STATUSES: { value: AlertFilters['status']; label: string }[] = [
  { value: 'Pending', label: 'Pendientes' },
  { value: 'InProgress', label: 'En camino' },
  { value: 'Resolved', label: 'Resueltas' },
];

export default function AuthorityAlertsScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const [filters, setFilters] = useState<AlertFilters>({});
  const [open, setOpen] = useState(false);

  const query = useInfiniteAlerts(filters);
  // Paginación real: el servidor devuelve páginas de más nuevas primero. Para ver las
  // urgentes antes, se usa el filtro de prioridad; no se reordena en el cliente porque
  // solo reordenaría las páginas ya cargadas y rompería el orden paginado.
  const data = useMemo(
    () => query.data?.pages.flatMap((p) => p.items) ?? [],
    [query.data],
  );
  const total = query.data?.pages[0]?.total ?? 0;

  const offline = query.isError && isNetworkError(query.error) && data.length > 0;
  const lastUpdated = query.dataUpdatedAt ? timeAgo(new Date(query.dataUpdatedAt).toISOString()) : undefined;
  const activeFilters = (filters.priority ? 1 : 0) + (filters.status ? 1 : 0);

  const header = (
    <View style={{ gap: spacing.md, marginBottom: spacing.sm }}>
      <Typography variant="h1">Reportes</Typography>
      <SearchBar placeholder="Buscar por zona…" onFilterPress={() => setOpen(true)} activeFilters={activeFilters} />
      {offline ? <OfflineNotice lastUpdated={lastUpdated} /> : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      {query.status === 'pending' ? (
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          {header}
          {[0, 1, 2].map((i) => (
            <AlertCard key={i} mode="authority" state="skeleton" category="" level="low" status="activa" timeAgo="" />
          ))}
        </View>
      ) : query.status === 'error' && !offline ? (
        <>
          <View style={{ padding: spacing.md }}>{header}</View>
          <ScreenError error={query.error} onRetry={() => query.refetch()} />
        </>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <AlertListItem alert={item} mode="authority" onPress={() => router.push(`/authority/alert/${item.id}`)} />
          )}
          ListEmptyComponent={
            <EmptyState icon="resolved" title="Sin reportes para estos filtros" message="Probá ajustar la prioridad o el estado." />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator style={{ paddingVertical: spacing.md }} color={colors.primary500} />
            ) : data.length > 0 && !query.hasNextPage ? (
              <Typography variant="caption" color="secondary" align="center" style={{ paddingVertical: spacing.md }}>
                {total} reporte{total === 1 ? '' : 's'} en total
              </Typography>
            ) : null
          }
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          refreshing={query.isRefetching}
          onRefresh={() => query.refetch()}
        />
      )}

      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Filtros" heightRatio={0.6}>
        <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
          <Typography variant="bodyMed">Prioridad</Typography>
          <View style={styles.chips}>
            {LEVELS.map((l) => (
              <FilterChip
                key={l.key}
                label={l.label}
                selected={filters.priority === l.key}
                onPress={() => setFilters((f) => ({ ...f, priority: f.priority === l.key ? undefined : l.key }))}
              />
            ))}
          </View>
          <Typography variant="bodyMed">Estado</Typography>
          <View style={styles.chips}>
            {STATUSES.map((s) => (
              <FilterChip
                key={s.value}
                label={s.label}
                selected={filters.status === s.value}
                onPress={() => setFilters((f) => ({ ...f, status: f.status === s.value ? undefined : s.value }))}
              />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="Limpiar" variant="tertiary" onPress={() => setFilters({})} fullWidth />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Aplicar" onPress={() => setOpen(false)} fullWidth />
            </View>
          </View>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
