import { useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MapPlaceholder, type MapMarkerPoint } from '@/components/screens';
import { Banner, Button, EmptyState, Typography } from '@/components/ui';
import { useAlerts } from '@/features/alerts/hooks/useAlerts';
import { toSeverity } from '@/features/alerts/mappers';
import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

const SPREAD = [
  { x: 0.32, y: 0.32 },
  { x: 0.6, y: 0.46 },
  { x: 0.44, y: 0.66 },
  { x: 0.74, y: 0.3 },
  { x: 0.22, y: 0.58 },
];

/** Authority map — read-only view of active alerts (sitemap §3.1). Placeholder. */
export default function AuthorityMapScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const query = useAlerts({});

  const data = (query.data ?? []).filter((a) => a.status !== 'Resolved' && a.status !== 'False');
  const offline = query.isError && isNetworkError(query.error) && data.length > 0;

  const markers: MapMarkerPoint[] = data.slice(0, SPREAD.length).map((a, i) => ({
    id: a.id,
    level: toSeverity(a.dangerLevel),
    x: SPREAD[i].x,
    y: SPREAD[i].y,
    onPress: () => router.push(`/authority/alert/${a.id}`),
  }));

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
          <MapPlaceholder>
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary500} />
            </View>
          </MapPlaceholder>
        ) : query.status === 'error' && !offline ? (
          <MapPlaceholder>
            <View style={[styles.center, { padding: spacing.lg }]}>
              <Banner tone="danger" title="No pudimos cargar el mapa" message="Revisá tu conexión e intentá de nuevo." />
              <View style={{ height: spacing.sm }} />
              <Button title="Reintentar" variant="secondary" onPress={() => query.refetch()} />
            </View>
          </MapPlaceholder>
        ) : data.length === 0 ? (
          <MapPlaceholder>
            <View style={styles.center}>
              <EmptyState icon="resolved" title="Sin alertas activas" message="No hay casos abiertos en el mapa." />
            </View>
          </MapPlaceholder>
        ) : (
          <MapPlaceholder markers={markers} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  titleWrap: { gap: 8 },
  mapArea: { flex: 1 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
