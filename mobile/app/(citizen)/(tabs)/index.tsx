import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { AlertMapView, type AlertMapViewHandle } from '@/features/map/components/AlertMapView';
import { DEFAULT_REGION, useAlertMap } from '@/features/map/hooks/useAlertMap';
import { useGeocodeSearch } from '@/features/map/hooks/useGeocodeSearch';
import { useMapRealtime } from '@/features/map/hooks/useMapRealtime';
import { useNearbyAlerts } from '@/features/map/hooks/useNearbyAlerts';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { useModules } from '@/features/categories/hooks/useModules';
import { filterCategories, groupCategories } from '@/features/categories/groups';
import { useUserLocation } from '@/features/map/hooks/useUserLocation';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { isNetworkError } from '@/lib/network';
import type { AlertFilters, AlertStatus, CategoryDto, ModuleDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

// Filtros multi-selección del mapa: OR entre valores del mismo grupo, AND entre grupos
// distintos. Se resuelven en el cliente (ya tiene todo el dataset "cercano" cargado, igual
// que la búsqueda por texto) para no tocar /api/reports ni el paginado real de autoridad.
interface MapFilters {
  categoryIds: number[];
  priorities: Priority[];
  statuses: AlertStatus[];
}
const EMPTY_MAP_FILTERS: MapFilters = { categoryIds: [], priorities: [], statuses: [] };

function toggleValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function CitizenMapScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const location = useUserLocation();

  const [filters, setFilters] = useState<MapFilters>(EMPTY_MAP_FILTERS);
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  // Se incrementa en cada apertura para remontar el sheet con un borrador limpio.
  const [createKey, setCreateKey] = useState(0);
  const mapViewRef = useRef<AlertMapViewHandle>(null);

  // Sin categoría/prioridad/estado: se filtran en el cliente (ver MapFilters). El servidor
  // solo acota por posición.
  const queryFilters = useMemo<AlertFilters>(
    () => ({ lat: location.coords?.latitude, lng: location.coords?.longitude }),
    [location.coords],
  );
  const alerts = useNearbyAlerts(queryFilters);
  const categories = useCategories();
  const modules = useModules();

  const data = useMemo(() => alerts.data ?? [], [alerts.data]);
  const offline = alerts.isError && isNetworkError(alerts.error) && data.length > 0;
  const activeFilters = filters.categoryIds.length + filters.priorities.length + filters.statuses.length;

  // Búsqueda: si el texto matchea una categoría conocida, filtra por animal (como antes). Si
  // no matchea ninguna, se interpreta como zona/dirección y se intenta geocoding — sin filtrar
  // los pines por el texto (no es una categoría), solo centrando el mapa si se encuentra algo.
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const q = debouncedSearch.toLowerCase();
  const matchesCategory = useMemo(
    () => q.length > 0 && (categories.data ?? []).some((c) => c.name.toLowerCase().includes(q)),
    [q, categories.data],
  );
  const shouldGeocode = q.length > 0 && !matchesCategory;
  const geocode = useGeocodeSearch(q, shouldGeocode);

  const visibleData = useMemo(() => {
    let list = data;
    if (filters.categoryIds.length) list = list.filter((a) => filters.categoryIds.includes(a.categoryId));
    if (filters.priorities.length) list = list.filter((a) => filters.priorities.includes(a.priority));
    if (filters.statuses.length) list = list.filter((a) => filters.statuses.includes(a.status));
    if (q && matchesCategory) list = list.filter((a) => a.categoryName.toLowerCase().includes(q));
    return list;
  }, [data, filters, q, matchesCategory]);

  const map = useAlertMap({ alerts: visibleData, userCoords: location.coords });

  // Centra el mapa cuando el geocoding encuentra un lugar (búsqueda de zona/dirección).
  useEffect(() => {
    if (geocode.data) mapViewRef.current?.centerOn(geocode.data);
  }, [geocode.data]);

  const searching = debouncedSearch.length > 0;
  const showCategoryEmpty = searching && matchesCategory && visibleData.length === 0;
  const showPlaceNotFound = searching && !matchesCategory && geocode.status !== 'pending' && geocode.data === null;
  const showSearchEmpty = showCategoryEmpty || showPlaceNotFound;
  const showQuietEmpty = !searching && data.length === 0;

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
          placeholder="Buscar zona o categoría"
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
            message="Activá la ubicación para ver tu posición y la distancia a los reportes."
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
            ref={mapViewRef}
            markers={map.markers}
            region={map.region}
            userCoords={location.status === 'granted' ? location.coords : null}
            onPressMarker={setPreviewId}
          />
        )}

        {/* Estado vacío sobre el mapa: distingue "sin resultados" (categoría sin alertas o
            lugar no encontrado) de "no hay alertas". Mismo componente para ambos casos de
            "sin resultados", sin UI nueva. */}
        {alerts.status === 'success' && showQuietEmpty ? (
          <View style={styles.center} pointerEvents="box-none">
            <EmptyState icon="map" title="Todo tranquilo por acá" message="No hay reportes activos en tu zona." />
          </View>
        ) : null}
        {alerts.status === 'success' && showSearchEmpty ? (
          <View style={styles.center} pointerEvents="box-none">
            <EmptyState
              icon="search"
              title="Sin resultados"
              message={`No encontramos reportes ni lugares para "${debouncedSearch}" en tu zona.`}
            />
          </View>
        ) : null}

        {/* FAB para crear un reporte. Deshabilitado sin conexión. */}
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
        modules={modules.data ?? []}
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

const STATUS_OPTIONS: { key: AlertStatusKey; label: string; value: AlertStatus }[] = [
  { key: 'activa', label: 'Activas', value: 'Pending' },
  { key: 'verificada', label: 'Verificadas', value: 'Verified' },
];

function FiltersSheet({
  visible,
  onClose,
  filters,
  onChange,
  categories,
  modules,
}: {
  visible: boolean;
  onClose: () => void;
  filters: MapFilters;
  onChange: (f: MapFilters) => void;
  categories: CategoryDto[];
  modules: ModuleDto[];
}) {
  const { spacing } = useTheme();
  const [query, setQuery] = useState('');
  // undefined = "Todos los módulos" (categorías de todos mezcladas, sin agrupar).
  const [moduleFilter, setModuleFilter] = useState<number | undefined>(undefined);

  const toggleCategory = (id: number) => onChange({ ...filters, categoryIds: toggleValue(filters.categoryIds, id) });
  const togglePriority = (p: Priority) => onChange({ ...filters, priorities: toggleValue(filters.priorities, p) });
  const toggleStatus = (s: AlertStatus) => onChange({ ...filters, statuses: toggleValue(filters.statuses, s) });

  const selectedModuleKey = modules.find((m) => m.id === moduleFilter)?.key;
  const categoriesInScope = useMemo(
    () => (moduleFilter ? categories.filter((c) => c.moduleId === moduleFilter) : categories),
    [categories, moduleFilter],
  );
  const filtered = useMemo(() => filterCategories(categoriesInScope, query), [categoriesInScope, query]);
  // El agrupado por DisplayOrder es la taxonomía propia de Fauna (ver groups.ts) — solo se aplica
  // cuando el filtro está acotado a Fauna. Con "Todos" o con otro módulo, lista plana sin agrupar.
  const faunaGroups = useMemo(
    () => (selectedModuleKey === 'fauna' ? groupCategories(filtered) : null),
    [filtered, selectedModuleKey],
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Filtros" heightRatio={0.85}>
      <ScrollView
        contentContainerStyle={{ gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {modules.length > 1 ? (
          <View style={{ gap: spacing.xs }}>
            <Typography variant="bodyMed">Módulo</Typography>
            <View style={styles.chips}>
              <FilterChip label="Todos" selected={moduleFilter === undefined} onPress={() => setModuleFilter(undefined)} />
              {modules.map((m) => (
                <FilterChip
                  key={m.id}
                  label={m.name}
                  selected={moduleFilter === m.id}
                  onPress={() => setModuleFilter(m.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Typography variant="bodyMed">Categoría</Typography>
        <SearchBar placeholder="Buscar categoría" value={query} onChangeText={setQuery} />
        {faunaGroups ? (
          faunaGroups.map((g) => (
            <View key={g.key} style={{ gap: 4 }}>
              <Typography variant="caption" color="secondary">
                {g.label}
              </Typography>
              <View style={styles.chips}>
                {g.categories.map((c) => (
                  <FilterChip
                    key={c.id}
                    label={c.name}
                    selected={filters.categoryIds.includes(c.id)}
                    onPress={() => toggleCategory(c.id)}
                  />
                ))}
              </View>
            </View>
          ))
        ) : (
          <View style={styles.chips}>
            {filtered.map((c) => (
              <FilterChip
                key={c.id}
                label={c.name}
                selected={filters.categoryIds.includes(c.id)}
                onPress={() => toggleCategory(c.id)}
              />
            ))}
          </View>
        )}

        <Typography variant="bodyMed">Nivel de prioridad</Typography>
        <View style={styles.chips}>
          {LEVELS.map((l) => (
            <FilterChip
              key={l.key}
              label={l.label}
              selected={filters.priorities.includes(l.key)}
              onPress={() => togglePriority(l.key)}
            />
          ))}
        </View>

        <Typography variant="bodyMed">Estado</Typography>
        <View style={styles.chips}>
          {STATUS_OPTIONS.map((s) => (
            <FilterChip
              key={s.key}
              label={s.label}
              selected={filters.statuses.includes(s.value)}
              onPress={() => toggleStatus(s.value)}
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
              onChange(EMPTY_MAP_FILTERS);
              setQuery('');
              setModuleFilter(undefined);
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
