import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

// Splash / bootstrap. The root layout resolves the session and redirects:
// session → (citizen)/(authority) by role · no session → onboarding (A4 decision).
export default function IndexScreen() {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bg, padding: spacing.lg }]}>
      <Typography variant="h1" colorValue={colors.primary500}>
        Habita
      </Typography>
      <ActivityIndicator color={colors.primary500} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
