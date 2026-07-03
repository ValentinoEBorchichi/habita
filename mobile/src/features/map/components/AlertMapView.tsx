import { useEffect, useMemo, useRef, useState } from 'react';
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

/**
 * ⚠️ ANDROID + GOOGLE MAPS KEY ⚠️
 * react-native-maps uses Google Maps on Android, which needs an API key in
 * app.json (`android.config.googleMaps.apiKey`). WITHOUT the key the map renders
 * as a BLANK GREY tile on Android — emulator included. iOS uses Apple Maps and
 * needs no key. The placeholder key is in app.json; swap it for a real one to see
 * the map on Android. See agt.md §15 (Fase 6) and §14.
 */
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

// Clustering (supercluster — the maintained Mapbox engine; react-native-map-clustering is
// unmaintained and doesn't support the New Architecture). We keep the existing MapView and only
// group markers so overlapping alerts in the same zone stop hiding each other. A lone alert in a
// zone is never grouped (supercluster only clusters ≥2 points within `radius`).
const CLUSTER_RADIUS = 60; // px
const CLUSTER_MAX_ZOOM = 18;

/** Per-point properties carried through supercluster (leaves keep the alert id; `cluster:false`). */
type PointProps = { cluster: false; alertId: string };

/** Web-mercator zoom (0–20) implied by the visible longitude span. */
function zoomForRegion(region: Region): number {
  const zoom = Math.round(Math.log2(360 / region.longitudeDelta));
  return Math.min(Math.max(zoom, 0), 20);
}

export interface AlertMapViewProps {
  markers: AlertMarker[];
  region: Region;
  userCoords: { latitude: number; longitude: number } | null;
  /** Tap a marker → AlertPreviewSheet (C8). */
  onPressMarker: (id: string) => void;
}

/**
 * Real interactive map (replaces MapPlaceholder, Fase 6). Severity-colored pins,
 * a pulse on recent markers (≤60s), the user's own report highlighted, the user
 * position dot in the secondary color (§6), and marker clustering so nearby alerts
 * don't hide one another.
 */
export function AlertMapView({ markers, region, userCoords, onPressMarker }: AlertMapViewProps) {
  const { colors } = useTheme();
  const mapRef = useRef<MapView>(null);

  // Live region drives which clusters are visible + at what zoom. Seeded from the initial region;
  // kept fresh by onRegionChangeComplete as the user pans/zooms (the map stays uncontrolled).
  const [viewRegion, setViewRegion] = useState<Region>(region);

  // Rebuild the index only when the markers change (filters/search/realtime already feed `markers`).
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

  // Recompute the visible clusters for the current viewport + zoom.
  const clusters = useMemo(() => {
    const bbox: [number, number, number, number] = [
      viewRegion.longitude - viewRegion.longitudeDelta / 2,
      viewRegion.latitude - viewRegion.latitudeDelta / 2,
      viewRegion.longitude + viewRegion.longitudeDelta / 2,
      viewRegion.latitude + viewRegion.latitudeDelta / 2,
    ];
    return index.getClusters(bbox, zoomForRegion(viewRegion));
  }, [index, viewRegion]);

  // "Volver a mi ubicación": recenter the map on the user when they pan away (§6).
  const recenter = () => {
    if (!userCoords) return;
    mapRef.current?.animateToRegion(
      { ...userCoords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
      350,
    );
  };

  // Tap a cluster → zoom in to break it apart (standard behavior); never opens a detail.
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

          // `point_count` only exists on cluster features → discriminates cluster vs. single alert.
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

      {/* Recenter button — sits above the FAB (bottom-right), only with GPS available. */}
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
}

function severityColor(colors: ColorTokens, level: SeverityLevel): string {
  return level === 'high' ? colors.severityHigh : level === 'med' ? colors.severityMed : colors.severityLow;
}

/** Circular cluster marker with the grouped count, styled with DS tokens (§6). */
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
  // Scale the bubble with the group size so a big cluster reads as denser.
  const size = count >= 50 ? 56 : count >= 10 ? 48 : 40;

  // Custom marker views can render blank on Android if tracking is frozen too early: track briefly,
  // then freeze for perf (same pattern as the alert pins).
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

  // Recent markers keep re-rendering so the pulse animates; non-recent ones
  // render once then freeze (perf). setState only ever runs in the timeout
  // callback, never synchronously in the effect body.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    if (marker.isRecent) return; // stays tracking while recent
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
