import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { SeverityLevel } from '@/constants/badges';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from '../ui/Icon';
import { Typography } from '../ui/Typography';

export interface MapMarkerPoint {
  id: string;
  level: SeverityLevel;
  // Posición relativa 0–1 dentro del lienzo del placeholder.
  x: number;
  y: number;
  onPress?: () => void;
}

export interface MapPlaceholderProps {
  markers?: MapMarkerPoint[];
  // Muestra el punto del usuario (se omite si no hay GPS).
  showUser?: boolean;
  // Overlays como el FAB, banners o la barra de búsqueda.
  children?: ReactNode;
}

// Reemplazo estático de react-native-maps: dibuja un lienzo con marcadores por
// severidad para probar los flujos del mapa sin build nativo ni key de Google Maps.
export function MapPlaceholder({ markers = [], showUser = false, children }: MapPlaceholderProps) {
  const { colors } = useTheme();

  const markerColor = (level: SeverityLevel) =>
    level === 'high' ? colors.severityHigh : level === 'med' ? colors.severityMed : colors.severityLow;

  return (
    <View style={[styles.canvas, { backgroundColor: colors.surfaceVar }]}>
      {/* grilla decorativa */}
      <View style={styles.grid} pointerEvents="none">
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={`h${i}`} style={[styles.hLine, { top: `${(i + 1) * 14}%`, backgroundColor: colors.border }]} />
        ))}
        {Array.from({ length: 4 }).map((_, i) => (
          <View key={`v${i}`} style={[styles.vLine, { left: `${(i + 1) * 20}%`, backgroundColor: colors.border }]} />
        ))}
      </View>

      <View style={[styles.label, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Icon name="map" size={14} color={colors.textSecondary} />
        <Typography variant="label" color="secondary">
          Mapa · placeholder (Fase 6)
        </Typography>
      </View>

      {markers.map((m) => (
        <View
          key={m.id}
          style={[styles.marker, { left: `${m.x * 100}%`, top: `${m.y * 100}%` }]}
          pointerEvents="box-none"
        >
          <View style={[styles.pin, { backgroundColor: markerColor(m.level), borderColor: colors.surface }]}>
            <Icon name="warning" size={12} color="#FFFFFF" />
          </View>
        </View>
      ))}

      {showUser ? (
        <View style={[styles.userDot, { backgroundColor: colors.info, borderColor: colors.surface }]} />
      ) : null}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1, overflow: 'hidden' },
  grid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  hLine: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, opacity: 0.6 },
  vLine: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth, opacity: 0.6 },
  label: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  marker: { position: 'absolute', marginLeft: -14, marginTop: -28 },
  pin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDot: {
    position: 'absolute',
    left: '50%',
    top: '60%',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    marginLeft: -8,
    marginTop: -8,
  },
});
