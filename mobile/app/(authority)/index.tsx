import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';

// Placeholder authority home (dark theme): proves the authority login + routing.
// The real dashboard/stats arrive in a later phase.
export default function AuthorityHome() {
  const { colors, spacing } = useTheme();
  const { user, signOut } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={[styles.content, { padding: spacing.lg, gap: spacing.md }]}>
        <Text style={[styles.title, { color: colors.primary500 }]}>
          Panel de autoridad
        </Text>
        <Text style={{ color: colors.textSecondary }}>
          {user?.displayName} · Rol: {user?.role}
        </Text>
        <Button title="Cerrar sesión" variant="secondary" onPress={() => signOut()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700' },
});
