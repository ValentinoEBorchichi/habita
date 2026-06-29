import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Circle, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import type { HeatmapPointDto } from '@/types/api';
import { useTheme } from '@/theme/ThemeProvider';

// react-native-maps uses Google Maps on Android (needs the app.json key); Apple Maps on iOS.
// We render weighted Circle overlays (not the provider-specific <Heatmap>) so intensity works
// on BOTH providers — see agt.md §15 (Fase 9) and §17.4.
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

// Resistencia, Chaco — fallback center when there are no points (matches the app's GPS fallback).
const RESISTENCIA: Region = {
  latitude: -27.45,
  longitude: -58.98,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export interface StatsHeatmapProps {
  points: HeatmapPointDto[];
}

/** Geographic heat: one translucent circle per point, radius/opacity scaled by its weight. */
export function StatsHeatmap({ points }: StatsHeatmapProps) {
  const { colors, radius } = useTheme();

  const region = useMemo(() => regionFor(points), [points]);
  const maxWeight = useMemo(() => Math.max(1, ...points.map((p) => p.weight)), [points]);

  return (
    <View style={[styles.map, { borderRadius: radius.lg, borderColor: colors.border }]}>
      <MapView
        provider={provider}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        pointerEvents="none"
      >
        {points.map((p, i) => {
          const intensity = p.weight / maxWeight; // 0..1
          // Layered glow: a wide faint circle + a tighter, stronger core.
          return (
            <View key={`${p.latitude}_${p.longitude}_${i}`}>
              <Circle
                center={{ latitude: p.latitude, longitude: p.longitude }}
                radius={250 + intensity * 450}
                fillColor={`rgba(196,43,43,${0.12 + intensity * 0.20})`}
                strokeColor="rgba(196,43,43,0)"
                strokeWidth={0}
              />
              <Circle
                center={{ latitude: p.latitude, longitude: p.longitude }}
                radius={120 + intensity * 200}
                fillColor={`rgba(196,43,43,${0.25 + intensity * 0.35})`}
                strokeColor="rgba(196,43,43,0)"
                strokeWidth={0}
              />
            </View>
          );
        })}
      </MapView>
    </View>
  );
}

/** Bounding box of the points (with padding) → an initial region; falls back to Resistencia. */
function regionFor(points: HeatmapPointDto[]): Region {
  if (points.length === 0) return RESISTENCIA;

  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.04, (maxLat - minLat) * 1.6),
    longitudeDelta: Math.max(0.04, (maxLng - minLng) * 1.6),
  };
}

const styles = StyleSheet.create({
  map: { height: 220, overflow: 'hidden', borderWidth: 1 },
});
