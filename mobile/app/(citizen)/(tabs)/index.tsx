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
  // Se incrementa en cada apertura para remontar el sheet con un borrador limpio.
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

  // Búsqueda por animal: filtro local (con debounce) sobre las alertas ya cargadas.
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const visibleData = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    if (!q) return data;
    return data.filter((a) => a.categoryName.toLowerCase().includes(q));
  }, [data, debouncedSearch]);

  const map = useAlertMap({ alerts: visibleData, userCoords: location.coords });

  // Mapa en vivo: se suscribe a la zona del usuario (o a Resistencia si no hay GPS) para
  // recibir alertas y cambios de estado sin recargar manualmente.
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

      {/* Banners de sin conexión / GPS, por encima del mapa. */}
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
          // Cargando: lienzo gris + spinner central.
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
          // Mapa interactivo: marcadores por prioridad, pulso y punto del usuario.
          <AlertMapView
            markers={map.markers}
            region={map.region}
            userCoords={location.status === 'granted' ? location.coords : null}
            onPressMarker={setPreviewId}
          />
        )}

        {/* Estado vacío sobre el mapa: distingue "sin resultados" de "no hay alertas". */}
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

        {/* FAB para crear alerta. Deshabilitado sin conexión. */}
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
  // Lista de categorías agrupadas + búsqueda rápida.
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
