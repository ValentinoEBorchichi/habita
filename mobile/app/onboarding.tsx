import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Typography, useToast } from '@/components/ui';
import type { IconKey } from '@/constants/icons';
import { useAuth } from '@/features/auth/AuthProvider';
import { markOnboardingSeen, onboardingSeenSync } from '@/features/onboarding/storage';
import { getApiErrorMessage } from '@/lib/apiError';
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
  const toast = useToast();
  const { signInAsGuest } = useAuth();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);

  // If the intro was already seen, open straight at the decision slide (A4).
  const initialIndex = onboardingSeenSync() ? LAST : 0;
  const [index, setIndex] = useState(initialIndex);
  const [guestLoading, setGuestLoading] = useState(false);

  const goTo = (to: number) => {
    setIndex(to);
    scrollRef.current?.scrollTo({ x: to * width, animated: true });
    if (to === LAST) void markOnboardingSeen();
  };

  // F1 — Reportar sin cuenta: open a guest session, then the citizen map.
  const onReportAnon = async () => {
    setGuestLoading(true);
    try {
      await markOnboardingSeen();
      await signInAsGuest();
      router.replace('/(citizen)/(tabs)');
    } catch (error) {
      toast.show({ tone: 'danger', message: getApiErrorMessage(error) });
    } finally {
      setGuestLoading(false);
    }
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
          // A4 — the entry decision: two buttons.
          <View style={{ gap: spacing.sm }}>
            <Button
              title="Reportar sin cuenta"
              onPress={() => void onReportAnon()}
              loading={guestLoading}
              fullWidth
            />
            <Button title="Crear cuenta" variant="secondary" onPress={onCreateAccount} fullWidth />
          </View>
        ) : (
          <Button title="Siguiente" onPress={() => goTo(index + 1)} fullWidth />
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
