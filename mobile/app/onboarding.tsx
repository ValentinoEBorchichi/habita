import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Typography } from '@/components/ui';
import type { IconKey } from '@/constants/icons';
import { markOnboardingSeen, onboardingSeenSync } from '@/features/onboarding/storage';
import { useTheme } from '@/theme/ThemeProvider';

interface Slide {
  icon: IconKey;
  title: string;
  body: string;
}

// Copy + icons per mockup A2 · A3 · A4.
const SLIDES: Slide[] = [
  {
    icon: 'camera',
    title: 'Reportá fauna en segundos',
    body: 'Sacá una foto, marcamos el lugar con GPS y avisamos a tus vecinos.',
  },
  {
    icon: 'location',
    title: 'Confirmá lo que ven otros',
    body: 'El mapa en tiempo real evita reportes duplicados y suma confianza.',
  },
  {
    icon: 'resolved',
    title: 'Las autoridades responden',
    body: 'Sabés si alguien fue a atender tu reporte. Cerramos el ciclo.',
  },
];

const LAST = SLIDES.length - 1;

export default function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);

  // If the intro was already seen, open straight at the decision slide (A4).
  const initialIndex = onboardingSeenSync() ? LAST : 0;
  const [index, setIndex] = useState(initialIndex);

  const goTo = (to: number) => {
    setIndex(to);
    scrollRef.current?.scrollTo({ x: to * width, animated: true });
    if (to === LAST) void markOnboardingSeen();
  };

  // F1 — Reportar sin cuenta: ahora pasa por verificación de teléfono (agt.md §15)
  // antes de abrir la sesión guest. La pantalla de teléfono entra al mapa al verificar.
  const onReportAnon = () => {
    void markOnboardingSeen();
    router.push('/(auth)/phone');
  };

  // F5 — Crear cuenta: go to registration (the root navigator routes to the map
  // once the account is created and the session loads).
  const onCreateAccount = () => {
    void markOnboardingSeen();
    router.push('/(auth)/register');
  };

  const onMomentumEnd = (offsetX: number) => {
    const next = Math.round(offsetX / width);
    setIndex(next);
    if (next === LAST) void markOnboardingSeen();
  };

  const isDecision = index === LAST;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      {/* "Saltar" only on the intro slides (A2/A3) — the decision can't be skipped. */}
      <View style={styles.skipRow}>
        {!isDecision ? (
          <Button title="Saltar" variant="tertiary" size="sm" onPress={() => goTo(LAST)} />
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: initialIndex * width, y: 0 }}
        onMomentumScrollEnd={(e) => onMomentumEnd(e.nativeEvent.contentOffset.x)}
        style={{ flex: 1 }}
      >
        {SLIDES.map((slide) => (
          <View key={slide.title} style={[styles.slide, { width, padding: spacing.xl }]}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primary100 }]}>
              <Icon name={slide.icon} size={48} color={colors.primary500} />
            </View>
            <Typography variant="h1" align="center">
              {slide.title}
            </Typography>
            <Typography variant="body" color="secondary" align="center">
              {slide.body}
            </Typography>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { padding: spacing.lg, gap: spacing.md }]}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View
              key={s.title}
              style={[
                styles.dot,
                { backgroundColor: i === index ? colors.primary500 : colors.border, width: i === index ? 20 : 8 },
              ]}
            />
          ))}
        </View>

        {isDecision ? (
          // A4 — the entry decision: two buttons. Stretch the container so both
          // fullWidth buttons resolve to the same (full) width — the footer centers
          // its children, so without this each button shrinks to its own text width.
          <View style={{ gap: spacing.sm, alignSelf: 'stretch' }}>
            <Button title="Reportar sin cuenta" onPress={onReportAnon} fullWidth />
            <Button title="Crear cuenta" variant="secondary" onPress={onCreateAccount} fullWidth />
          </View>
        ) : (
          <View style={{ alignSelf: 'stretch' }}>
            <Button title="Siguiente" onPress={() => goTo(index + 1)} fullWidth />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  skipRow: { alignItems: 'flex-end', paddingHorizontal: 8, minHeight: 44, justifyContent: 'center' },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  iconWrap: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  footer: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
});
