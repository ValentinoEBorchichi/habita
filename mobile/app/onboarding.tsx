import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Typography } from '@/components/ui';
import type { IconKey } from '@/constants/icons';
import { markOnboardingSeen } from '@/features/onboarding/storage';
import { useTheme } from '@/theme/ThemeProvider';

interface Slide {
  icon: IconKey;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  {
    icon: 'camera',
    title: 'Reportá fauna urbana',
    body: 'Sacá una foto, elegí el tipo de animal y el nivel de peligro. En menos de un minuto.',
  },
  {
    icon: 'location',
    title: 'Avisamos a tus vecinos',
    body: 'Tu reporte llega en tiempo real a quienes están cerca y a las autoridades.',
  },
  {
    icon: 'confirm',
    title: 'La comunidad valida',
    body: 'Confirmá o descartá alertas y seguí los casos hasta que se resuelven.',
  },
];

export default function OnboardingScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const finish = async () => {
    await markOnboardingSeen();
    router.replace('/(citizen)/(tabs)');
  };

  const next = () => {
    if (index < SLIDES.length - 1) {
      const to = index + 1;
      setIndex(to);
      scrollRef.current?.scrollTo({ x: to * width, animated: true });
    } else {
      void finish();
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={styles.skipRow}>
        <Button title="Saltar" variant="tertiary" size="sm" onPress={() => void finish()} />
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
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

      <View style={[styles.footer, { padding: spacing.lg, gap: spacing.lg }]}>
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
        <Button title={index === SLIDES.length - 1 ? 'Empezar' : 'Siguiente'} onPress={next} fullWidth />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  skipRow: { alignItems: 'flex-end', paddingHorizontal: 8 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  iconWrap: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  footer: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
});
