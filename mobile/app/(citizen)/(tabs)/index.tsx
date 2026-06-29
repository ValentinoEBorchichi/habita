import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Banner,
  BottomSheet,
  Button,
  EmptyState,
  FAB,
  FilterChip,
  SearchBar,
  Typography,
} from '@/components/ui';
import type { AlertStatusKey } from '@/constants/badges';
import { AlertPreviewSheet } from '@/features/alerts/components/AlertPreviewSheet';
import { CreateAlertBottomSheet } from '@/features/alerts/components/createAlert/CreateAlertBottomSheet';
import { AlertMapView } from '@/features/map/components/AlertMapView';
import { DEFAULT_REGION, useAlertMap } from '@/features/map/hooks/useAlertMap';
import { useMapRealtime } from '@/features/map/hooks/useMapRealtime';
import { useNearbyAlerts } from '@/features/map/hooks/useNearbyAlerts';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { filterCategories, groupCategories } from '@/features/categories/groups';
import { useUserLocation } from '@/features/map/hooks/useUserLocation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { isNetworkError } from '@/lib/network';
import type { AlertFilters, CategoryDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

export default function CitizenMapScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const location = useUserLocation();

  const [filters, setFilters] = useState<AlertFilters>({});
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  // Bumped on each open so the create sheet remounts with a fresh draft.
  const [createKey, setCreateKey] = useState(0);

  const queryFilters = useMemo<AlertFilters>(
    () => ({ ...filters, lat: location.coords?.latitude, lng: location.coords?.longitude }),
    [filters, location.coords],
  );
  const alerts = useNearbyAlerts(queryFilters);
  const categories = useCategories();

  const data = useMemo(() => alerts.data ?? [], [alerts.data]);
  const offline = alerts.isError && isNetworkError(alerts.error) && data.length > 0;
  const activeFilters = (filters.categoryId ? 1 : 0) + (filters.priority ? 1 : 0) + (filters.status ? 1 : 0);

  // Search-by-animal: client-side filter (debounced) over the already-loaded alerts, matching
  // the category name. Zone/address search is a future phase (needs geocoding).
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const visibleData = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    if (!q) return data;
    return data.filter((a) => a.categoryName.toLowerCase().includes(q));
  }, [data, debouncedSearch]);

  // Markers + initial region derived from the (filtered) alerts and the user position.
  const map = useAlertMap({ alerts: visibleData, userCoords: location.coords });

  // Live map: subscribe to the proximity group for the user's cell (or the Resistencia fallback
  // when there's no GPS, so the area is still stable). New High-priority alerts and status changes
  // land without a manual refetch.
  const areaCoords = useMemo(
    () =>
      location.coords ?? {
        latitude: DEFAULT_REGION.latitude,
        longitude: DEFAULT_REGION.longitude,
      },
    [location.coords],
  );
  useMapRealtime(areaCoords);

  const previewAlert = data.find((a) => a.id === previewId) ?? null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={[styles.searchWrap, { padding: spacing.md }]}>
        <SearchBar
          placeholder="Buscar zona o animal"
          value={search}
          onChangeText={setSearch}
          onFilterPress={() => setFiltersOpen(true)}
          activeFilters={activeFilters}
        />
      </View>

      {/* Banners (offline / GPS) sit above the map per §4.4. */}
      <View style={{ paddingHorizontal: spacing.md, gap: spacing.sm }}>
        {offline ? (
          <Banner tone="warning" icon="info" title="Sin conexión" message="Mostrando el mapa guardado." />
        ) : null}
        {location.status === 'denied' || location.status === 'unavailable' ? (
          <Banner
            tone="warning"
            icon="location"
            title="GPS no disponible"
            message="Activá la ubicación para ver tu posición y la distancia a las alertas."
          />
        ) : null}
      </View>

      <View style={styles.mapArea}>
        {alerts.status === 'pending' ? (
          // Loading: skeleton canvas + central spinner (§4.4).
          <View style={[styles.mapFallback, { backgroundColor: colors.surfaceVar }]}>
            <ActivityIndicator color={colors.primary500} />
          </View>
        ) : alerts.status === 'error' && !offline ? (
          <View style={[styles.mapFallback, { backgroundColor: colors.surfaceVar, padding: spacing.lg }]}>
            <Banner
              tone="danger"
              title="No pudimos cargar el mapa"
              message="Revisá tu conexión e intentá de nuevo."
            />
            <View style={{ height: spacing.sm }} />
            <Button title="Reintentar" variant="secondary" onPress={() => alerts.refetch()} />
          </View>
        ) : (
          // Real interactive map (Fase 6): markers por prioridad, pulse, punto del usuario.
          <AlertMapView
            markers={map.markers}
            region={map.region}
            userCoords={location.status === 'granted' ? location.coords : null}
            onPressMarker={setPreviewId}
          />
        )}

        {/* Empty state overlaid on the live map (§4.4 vacío). Distingue "sin resultados de
            búsqueda" de "no hay alertas". */}
        {alerts.status === 'success' && visibleData.length === 0 ? (
          <View style={styles.center} pointerEvents="box-none">
            {debouncedSearch ? (
              <EmptyState
                icon="search"
                title="Sin resultados"
                message={`No encontramos alertas de "${debouncedSearch}" en tu zona.`}
              />
            ) : (
              <EmptyState icon="map" title="Todo tranquilo por acá" message="No hay alertas activas en tu zona." />
            )}
          </View>
        ) : null}

        {/* FAB → Crear alerta. Disabled offline (§4.4). */}
        <FAB
          icon="report"
          disabled={offline}
          onPress={() => {
            setCreateKey((k) => k + 1);
            setCreateOpen(true);
          }}
        />
      </View>

      <FiltersSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onChange={setFilters}
        categories={categories.data ?? []}
      />

      <AlertPreviewSheet
        alert={previewAlert}
        onClose={() => setPreviewId(null)}
        onSeeMore={() => {
          const id = previewId;
          setPreviewId(null);
          if (id) router.push(`/alert/${id}`);
        }}
      />

      <CreateAlertBottomSheet
        key={createKey}
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        initialCoords={location.status === 'granted' ? location.coords : null}
      />
    </SafeAreaView>
  );
}

const STATUS_OPTIONS: { key: AlertStatusKey; label: string; value: AlertFilters['status'] }[] = [
  { key: 'activa', label: 'Activas', value: 'Pending' },
  { key: 'verificada', label: 'Verificadas', value: 'Verified' },
];

function FiltersSheet({
  visible,
  onClose,
  filters,
  onChange,
  categories,
}: {
  visible: boolean;
  onClose: () => void;
  filters: AlertFilters;
  onChange: (f: AlertFilters) => void;
  categories: CategoryDto[];
}) {
  const { spacing } = useTheme();
  const [query, setQuery] = useState('');

  const set = (patch: Partial<AlertFilters>) => onChange({ ...filters, ...patch });
  // Closed list from GET /api/categories, grouped by DisplayOrder + quick search.
  const groups = useMemo(() => groupCategories(filterCategories(categories, query)), [categories, query]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filtros" heightRatio={0.85}>
      <ScrollView
        contentContainerStyle={{ gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Typography variant="bodyMed">Animal</Typography>
        <SearchBar placeholder="Buscar animal" value={query} onChangeText={setQuery} />
        {groups.map((g) => (
          <View key={g.key} style={{ gap: 4 }}>
            <Typography variant="caption" color="secondary">
              {g.label}
            </Typography>
            <View style={styles.chips}>
              {g.categories.map((c) => (
                <FilterChip
                  key={c.id}
                  label={c.name}
                  selected={filters.categoryId === c.id}
                  onPress={() => set({ categoryId: filters.categoryId === c.id ? undefined : c.id })}
                />
              ))}
            </View>
          </View>
        ))}

        <Typography variant="bodyMed">Nivel de prioridad</Typography>
        <View style={styles.chips}>
          {LEVELS.map((l) => (
            <FilterChip
              key={l.key}
              label={l.label}
              selected={filters.priority === l.key}
              onPress={() => set({ priority: filters.priority === l.key ? undefined : l.key })}
            />
          ))}
        </View>

        <Typography variant="bodyMed">Estado</Typography>
        <View style={styles.chips}>
          {STATUS_OPTIONS.map((s) => (
            <FilterChip
              key={s.key}
              label={s.label}
              selected={filters.status === s.value}
              onPress={() => set({ status: filters.status === s.value ? undefined : s.value })}
            />
          ))}
        </View>
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            title="Limpiar"
            variant="tertiary"
            onPress={() => {
              onChange({});
              setQuery('');
            }}
            fullWidth
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Aplicar" onPress={onClose} fullWidth />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  searchWrap: { paddingBottom: 8 },
  mapArea: { flex: 1, position: 'relative' },
  mapFallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
