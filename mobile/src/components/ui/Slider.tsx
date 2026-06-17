import { useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

export interface SliderProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}

/**
 * Minimal continuous slider (Foundations §8 — used by the notification radius in
 * Configuración G4). Built on PanResponder to avoid a new dependency. The
 * responder is recreated per render so its callbacks always see the latest
 * width / props (no refs, no stale closures).
 */
export function Slider({ min, max, step = 1, value, onChange }: SliderProps) {
  const { colors, radius } = useTheme();
  const [width, setWidth] = useState(1);

  const setFromX = (x: number) => {
    const ratio = Math.min(1, Math.max(0, x / width));
    const snapped = Math.round((min + ratio * (max - min)) / step) * step;
    onChange(Math.min(max, Math.max(min, snapped)));
  };

  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => setFromX(e.nativeEvent.locationX),
    onPanResponderMove: (e) => setFromX(e.nativeEvent.locationX),
  });

  const pct = max > min ? (value - min) / (max - min) : 0;

  return (
    <View
      style={styles.hitArea}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
      {...pan.panHandlers}
    >
      <View style={[styles.track, { backgroundColor: colors.surfaceVar, borderRadius: radius.full }]}>
        <View
          style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.primary500, borderRadius: radius.full }}
        />
      </View>
      <View
        style={[
          styles.knob,
          { left: pct * width - 11, backgroundColor: colors.primary500, borderColor: colors.surface },
        ]}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hitArea: { height: MIN_TOUCH_TARGET, justifyContent: 'center' },
  track: { height: 6, overflow: 'hidden' },
  knob: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 3,
  },
});
