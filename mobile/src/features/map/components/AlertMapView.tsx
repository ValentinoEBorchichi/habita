import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui';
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

export interface AlertMapViewProps {
  markers: AlertMarker[];
  region: Region;
  userCoords: { latitude: number; longitude: number } | null;
  /** Tap a marker → AlertPreviewSheet (C8). */
  onPressMarker: (id: string) => void;
}

/**
 * Real interactive map (replaces MapPlaceholder, Fase 6). Severity-colored pins,
 * a pulse on recent markers (≤60s), the user's own report highlighted, and the
 * user position dot in the secondary color (§6).
 */
export function AlertMapView({ markers, region, userCoords, onPressMarker }: AlertMapViewProps) {
  const { colors } = useTheme();
  const mapRef = useRef<MapView>(null);

  // "Volver a mi ubicación": recenter the map on the user when they pan away (§6).
  const recenter = () => {
    if (!userCoords) return;
    mapRef.current?.animateToRegion(
      { ...userCoords, latitudeDelta: 0.04, longitudeDelta: 0.04 },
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
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {markers.map((m) => (
          <AlertMarkerPin key={m.id} marker={m} colors={colors} onPress={() => onPressMarker(m.id)} />
        ))}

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
