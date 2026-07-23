import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Banner, Button, EmptyState, Typography } from '@/components/ui';
import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import { AlertMapView } from '@/features/map/components/AlertMapView';
import { DEFAULT_REGION, useAlertMap } from '@/features/map/hooks/useAlertMap';
import { useMapRealtime } from '@/features/map/hooks/useMapRealtime';
import { useUserLocation } from '@/features/map/hooks/useUserLocation';
import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

// Mapa de autoridad: vista de solo lectura de las alertas activas.
export default function AuthorityMapScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const location = useUserLocation();
  const query = useAlerts({});

  const data = useMemo(
    () => (query.data ?? []).filter((a) => a.status !== 'Resolved' && a.status !== 'False'),
    [query.data],
  );
  const offline = query.isError && isNetworkError(query.error) && data.length > 0;

  // Misma derivación que el mapa del ciudadano: marcadores + región inicial.
  const map = useAlertMap({
    alerts: data,
    userCoords: location.status === 'granted' ? location.coords : null,
  });

  // Mapa en vivo: se suscribe a la zona operativa para recibir alertas nuevas y cambios de
  // estado sin recargar manualmente (mismo mecanismo que el mapa del ciudadano).
  const areaCoords = useMemo(
    () =>
      location.coords ?? {
        latitude: DEFAULT_REGION.latitude,
        longitude: DEFAULT_REGION.longitude,
      },
    [location.coords],
  );
  useMapRealtime(areaCoords);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <View style={[styles.titleWrap, { padding: spacing.md }]}>
        <Typography variant="h2">Mapa operativo</Typography>
        {offline ? (
          <Banner tone="warning" icon="info" title="Sin conexión" message="Mostrando el mapa guardado." />
        ) : null}
      </View>

      <View style={styles.mapArea}>
        {query.status === 'pending' ? (
          <View style={[styles.mapFallback, { backgroundColor: colors.surfaceVar }]}>
            <ActivityIndicator color={colors.primary500} />
          </View>
        ) : query.status === 'error' && !offline ? (
          <View style={[styles.mapFallback, { backgroundColor: colors.surfaceVar, padding: spacing.lg }]}>
            <Banner tone="danger" title="No pudimos cargar el mapa" message="Revisá tu conexión e intentá de nuevo." />
            <View style={{ height: spacing.sm }} />
            <Button title="Reintentar" variant="secondary" onPress={() => query.refetch()} />
          </View>
        ) : (
          // Mapa interactivo: marcadores por prioridad, pulso y punto del usuario.
          <AlertMapView
            markers={map.markers}
            region={map.region}
            userCoords={location.status === 'granted' ? location.coords : null}
            onPressMarker={(id) => router.push(`/authority/alert/${id}`)}
          />
        )}

        {/* Estado vacío sobre el mapa. */}
        {query.status === 'success' && data.length === 0 ? (
          <View style={styles.center} pointerEvents="box-none">
            <EmptyState icon="resolved" title="Sin reportes activos" message="No hay casos abiertos en el mapa." />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  titleWrap: { gap: 8 },
  mapArea: { flex: 1, position: 'relative' },
  mapFallback: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
