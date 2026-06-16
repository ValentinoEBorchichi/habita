import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

import { Typography } from './Typography';

// Reanimated shared values are mutated by design from gesture handlers and the
// open/close effect; the React-Compiler immutability rule doesn't model them.
/* eslint-disable react-hooks/immutability */

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Fraction of screen height (0–0.9). Clamped to 90% max (Foundations §8). */
  heightRatio?: number;
  children: React.ReactNode;
}

const CLOSE_THRESHOLD = 120;

/**
 * Modal bottom sheet with a drag handle and swipe-to-dismiss (Foundations §8 ·
 * §9.2). Caps at 90% of the screen; tap on the scrim also closes.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  heightRatio = 0.5,
  children,
}: BottomSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();

  const sheetHeight = Math.min(heightRatio, 0.9) * screenH;
  const translateY = useSharedValue(sheetHeight);

  useEffect(() => {
    translateY.value = withTiming(visible ? 0 : sheetHeight, { duration: 300 });
  }, [visible, sheetHeight, translateY]);

  const close = () => {
    translateY.value = withTiming(sheetHeight, { duration: 200 }, (finished) => {
      if (finished) runOnJS(onClose)();
    });
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateY.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY > CLOSE_THRESHOLD || e.velocityY > 800) {
        translateY.value = withTiming(sheetHeight, { duration: 200 }, (finished) => {
          if (finished) runOnJS(onClose)();
        });
      } else {
        translateY.value = withTiming(0, { duration: 150 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.fill}>
        <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Cerrar" />
        <Animated.View
          style={[
            styles.sheet,
            animatedStyle,
            {
              height: sheetHeight,
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingBottom: insets.bottom + spacing.md,
            },
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={styles.handleZone}>
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
              {title ? (
                <Typography variant="h3" align="center" style={{ marginTop: 8 }}>
                  {title}
                </Typography>
              ) : null}
            </View>
          </GestureDetector>
          <View style={[styles.content, { paddingHorizontal: spacing.md }]}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    width: '100%',
    shadowColor: '#0D3826',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  handleZone: { alignItems: 'center', paddingTop: 10, paddingBottom: 8 },
  handle: { width: 40, height: 5, borderRadius: 999 },
  content: { flex: 1 },
});
