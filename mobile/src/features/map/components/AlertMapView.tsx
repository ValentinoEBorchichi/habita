import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Supercluster from 'supercluster';

import { Icon, Typography } from '@/components/ui';
import type { SeverityLevel } from '@/constants/badges';
import type { ColorTokens } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import type { AlertMarker } from '../hooks/useAlertMap';

// En Android el mapa usa Google Maps y necesita la API key en app.json; sin ella
// el mapa aparece gris. iOS usa Apple Maps y no requiere key.
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

// Agrupa marcadores cercanos para que las alertas de una misma zona no se tapen.
const CLUSTER_RADIUS = 60;
const CLUSTER_MAX_ZOOM = 18;

type PointProps = { cluster: false; alertId: string };

function zoomForRegion(region: Region): number {
  const zoom = Math.round(Math.log2(360 / region.longitudeDelta));
  return Math.min(Math.max(zoom, 0), 20);
}

export interface AlertMapViewProps {
  markers: AlertMarker[];
  region: Region;
  userCoords: { latitude: number; longitude: number } | null;
  onPressMarker: (id: string) => void;
}

// Métodos imperativos expuestos al padre (ej. centrar en un resultado de geocoding).
export interface AlertMapViewHandle {
  centerOn: (coords: { latitude: number; longitude: number }) => void;
}

export const AlertMapView = forwardRef<AlertMapViewHandle, AlertMapViewProps>(function AlertMapView(
  { markers, region, userCoords, onPressMarker },
  ref,
) {
  const { colors } = useTheme();
  const mapRef = useRef<MapView>(null);

  useImperativeHandle(ref, () => ({
    centerOn: (coords) => {
      mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 350);
    },
  }));

  // Región visible actual; determina qué clusters se muestran y a qué zoom.
  const [viewRegion, setViewRegion] = useState<Region>(region);

  const index = useMemo(() => {
    const sc = new Supercluster<PointProps>({ radius: CLUSTER_RADIUS, maxZoom: CLUSTER_MAX_ZOOM });
    sc.load(
      markers.map((m) => ({
        type: 'Feature' as const,
        properties: { cluster: false as const, alertId: m.id },
        geometry: {
          type: 'Point' as const,
          coordinates: [m.coordinate.longitude, m.coordinate.latitude],
        },
      })),
    );
    return sc;
  }, [markers]);

  const markersById = useMemo(() => {
    const map = new Map<string, AlertMarker>();
    for (const m of markers) map.set(m.id, m);
    return map;
  }, [markers]);

  const clusters = useMemo(() => {
    const bbox: [number, number, number, number] = [
      viewRegion.longitude - viewRegion.longitudeDelta / 2,
      viewRegion.latitude - viewRegion.latitudeDelta / 2,
      viewRegion.longitude + viewRegion.longitudeDelta / 2,
      viewRegion.latitude + viewRegion.latitudeDelta / 2,
    ];
    return index.getClusters(bbox, zoomForRegion(viewRegion));
  }, [index, viewRegion]);

  // Vuelve a centrar el mapa en la ubicación del usuario.
  const recenter = () => {
    if (!userCoords) return;
    mapRef.current?.animateToRegion(
      { ...userCoords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
      350,
    );
  };

  // Al tocar un cluster hace zoom para separarlo.
  const expandCluster = (clusterId: number, coordinate: { latitude: number; longitude: number }) => {
    const zoom = Math.min(index.getClusterExpansionZoom(clusterId), 20);
    const longitudeDelta = 360 / 2 ** zoom;
    const ratio = viewRegion.latitudeDelta / viewRegion.longitudeDelta || 1;
    mapRef.current?.animateToRegion(
      { ...coordinate, longitudeDelta, latitudeDelta: longitudeDelta * ratio },
      350,
    );
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        provider={provider}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        onRegionChangeComplete={setViewRegion}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {clusters.map((c) => {
          const props = c.properties;
          const [lng, lat] = c.geometry.coordinates;
          const coordinate = { latitude: lat, longitude: lng };

          // point_count solo existe en clusters: distingue cluster de alerta suelta.
          if ('point_count' in props) {
            return (
              <ClusterPin
                key={`cluster-${props.cluster_id}`}
                coordinate={coordinate}
                count={props.point_count}
                label={String(props.point_count_abbreviated)}
                colors={colors}
                onPress={() => expandCluster(props.cluster_id, coordinate)}
              />
            );
          }

          const marker = markersById.get(props.alertId);
          if (!marker) return null;
          return (
            <AlertMarkerPin
              key={marker.id}
              marker={marker}
              colors={colors}
              onPress={() => onPressMarker(marker.id)}
            />
          );
        })}

        {userCoords ? (
          <Marker coordinate={userCoords} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={[styles.userDot, { backgroundColor: colors.secondary, borderColor: colors.surface }]} />
          </Marker>
        ) : null}
      </MapView>

      {userCoords ? (
        <Pressable
          onPress={recenter}
          accessibilityRole="button"
          accessibilityLabel="Volver a mi ubicación"
          hitSlop={8}
          style={({ pressed }) => [
            styles.recenter,
            { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Icon name="locate" size={22} color={colors.primary500} />
        </Pressable>
      ) : null}
    </View>
  );
});

function severityColor(colors: ColorTokens, level: SeverityLevel): string {
  return level === 'high' ? colors.severityHigh : level === 'med' ? colors.severityMed : colors.severityLow;
}

function ClusterPin({
  coordinate,
  count,
  label,
  colors,
  onPress,
}: {
  coordinate: { latitude: number; longitude: number };
  count: number;
  label: string;
  colors: ColorTokens;
  onPress: () => void;
}) {
  const size = count >= 50 ? 56 : count >= 10 ? 48 : 40;

  // En Android la vista del marcador puede salir en blanco si se congela muy pronto:
  // se rastrea un instante y luego se congela por rendimiento.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setTracks(false), 600);
    return () => clearTimeout(t);
  }, [label, size]);

  return (
    <Marker coordinate={coordinate} onPress={onPress} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={tracks}>
      <View
        style={[
          styles.cluster,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primary500,
            borderColor: colors.surface,
          },
        ]}
      >
        <Typography variant="label" colorValue="#FFFFFF">
          {label}
        </Typography>
      </View>
    </Marker>
  );
}

function AlertMarkerPin({
  marker,
  colors,
  onPress,
}: {
  marker: AlertMarker;
  colors: ColorTokens;
  onPress: () => void;
}) {
  const color = severityColor(colors, marker.severity);
  const scale = useSharedValue(1);

  // Los marcadores recientes siguen animando el pulso; el resto se congela por rendimiento.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    if (marker.isRecent) return;
    const t = setTimeout(() => setTracks(false), 600);
    return () => clearTimeout(t);
  }, [marker.isRecent]);

  useEffect(() => {
    if (!marker.isRecent) {
      scale.value = 1;
      return;
    }
    scale.value = withRepeat(withTiming(1.9, { duration: 1300, easing: Easing.out(Easing.ease) }), -1, false);
  }, [marker.isRecent, scale]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: Math.max(0, (1.9 - scale.value) / 0.9) * 0.5,
  }));

  const size = marker.isMine ? 32 : 28;

  return (
    <Marker
      coordinate={marker.coordinate}
      onPress={onPress}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
    >
      <View style={styles.markerWrap}>
        {marker.isRecent ? (
          <Animated.View style={[styles.halo, haloStyle, { backgroundColor: color }]} pointerEvents="none" />
        ) : null}
        <View
          style={[
            styles.pin,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
              borderColor: marker.isMine ? colors.primary500 : colors.surface,
              borderWidth: marker.isMine ? 3 : 2,
            },
          ]}
        >
          <Icon name="warning" size={12} color="#FFFFFF" />
        </View>
      </View>
    </Marker>
  );
}

const HALO = 56;

const styles = StyleSheet.create({
  markerWrap: { width: HALO, height: HALO, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: HALO, height: HALO, borderRadius: HALO / 2 },
  pin: { alignItems: 'center', justifyContent: 'center' },
  cluster: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    shadowColor: '#0D3826',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  userDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  recenter: {
    position: 'absolute',
    right: 22,
    bottom: 92,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D3826',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
});
