import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapPlaceholder, type MapMarkerPoint } from '@/components/screens';
import {
  Banner,
  BottomSheet,
  Button,
  EmptyState,
  FAB,
  FilterChip,
  SearchBar,
  Typography,
  useToast,
} from '@/components/ui';
import type { AlertStatusKey, SeverityLevel } from '@/constants/badges';
import { AlertPreviewSheet } from '@/features/alerts/components/AlertPreviewSheet';
import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import { toSeverity } from '@/features/alerts/mappers';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { filterCategories, groupCategories } from '@/features/categories/groups';
import { useUserLocation } from '@/features/map/hooks/useUserLocation';
import { isNetworkError } from '@/lib/network';
import type { AlertFilters, CategoryDto, Priority } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

// Deterministic spread of markers over the placeholder canvas.
const SPREAD: { x: number; y: number }[] = [
  { x: 0.3, y: 0.35 },
  { x: 0.62, y: 0.5 },
  { x: 0.45, y: 0.68 },
  { x: 0.75, y: 0.28 },
  { x: 0.2, y: 0.6 },
];

const LEVELS: { key: Priority; label: string }[] = [
  { key: 'High', label: 'Alta' },
  { key: 'Medium', label: 'Media' },
  { key: 'Low', label: 'Baja' },
];

export default function CitizenMapScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const location = useUserLocation();

  const [filters, setFilters] = useState<AlertFilters>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const queryFilters = useMemo<AlertFilters>(
    () => ({ ...filters, lat: location.coords?.latitude, lng: location.coords?.longitude }),
    [filters, location.coords],
  );
  const alerts = useAlerts(queryFilters);
  const categories = useCategories();

  const data = alerts.data ?? [];
  const offline = alerts.isError && isNetworkError(alerts.error) && data.length > 0;
  const activeFilters = (filters.categoryId ? 1 : 0) + (filters.priority ? 1 : 0) + (filters.status ? 1 : 0);

  // Tap a marker → preview sheet (C8); "Ver más" opens the full detail.
  const markers: MapMarkerPoint[] = data.slice(0, SPREAD.length).map((a, i) => ({
    id: a.id,
    level: toSeverity(a.priority) as SeverityLevel,
    x: SPREAD[i].x,
    y: SPREAD[i].y,
    onPress: () => setPreviewId(a.id),
  }));

  const previewAlert = data.find((a) => a.id === previewId) ?? null;

  const reportSoon = () =>
    toast.show({ tone: 'info', message: 'Crear alerta llega en la próxima fase.' });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={[styles.searchWrap, { padding: spacing.md }]}>
        <SearchBar
          placeholder="Buscar zona o animal"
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
          // Loading: skeleton map + central spinner (§4.4).
          <MapPlaceholder>
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary500} />
            </View>
          </MapPlaceholder>
        ) : alerts.status === 'error' && !offline ? (
          <MapPlaceholder>
            <View style={[styles.center, { padding: spacing.lg }]}>
              <Banner
                tone="danger"
                title="No pudimos cargar el mapa"
                message="Revisá tu conexión e intentá de nuevo."
              />
              <View style={{ height: spacing.sm }} />
              <Button title="Reintentar" variant="secondary" onPress={() => alerts.refetch()} />
            </View>
          </MapPlaceholder>
        ) : data.length === 0 ? (
          <MapPlaceholder showUser={location.status === 'granted'}>
            <View style={styles.center}>
              <EmptyState
                icon="map"
                title="Todo tranquilo por acá"
                message="No hay alertas activas en tu zona."
              />
            </View>
          </MapPlaceholder>
        ) : (
          <MapPlaceholder markers={markers} showUser={location.status === 'granted'} />
        )}

        {/* FAB → Crear alerta (Fase 6). Disabled offline (§4.4). */}
        <FAB icon="report" disabled={offline} onPress={reportSoon} />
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
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
