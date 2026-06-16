import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';

// Placeholder citizen home: proves the guest/citizen session and routing work.
// The real map/alerts/profile tabs arrive in a later phase.
export default function CitizenHome() {
  const { colors, spacing } = useTheme();
  const { user, isAnonymous, signOut } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={[styles.content, { padding: spacing.lg, gap: spacing.md }]}>
        <Text style={[styles.title, { color: colors.primary500 }]}>
          Hola, {user?.displayName ?? 'vecino'}
        </Text>
        <Text style={{ color: colors.textSecondary }}>
          Rol: {user?.role} · Ciudadano
        </Text>

        <Link href="/kitchen-sink" style={[styles.link, { color: colors.secondary }]}>
          Ver biblioteca de UI (kitchen sink)
        </Link>

        {isAnonymous ? (
          <View style={[styles.banner, { backgroundColor: colors.primary50, borderRadius: 12, padding: spacing.md, gap: spacing.sm }]}>
            <Text style={{ color: colors.textPrimary }}>
              Estás como invitado. Creá una cuenta para validar y seguir alertas.
            </Text>
            <Link href="/(auth)/register" style={[styles.link, { color: colors.primary500 }]}>
              Crear cuenta
            </Link>
            <Link href="/(auth)/login" style={[styles.link, { color: colors.secondary }]}>
              Ya tengo cuenta
            </Link>
          </View>
        ) : (
          <Button title="Cerrar sesión" variant="secondary" onPress={() => signOut()} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700' },
  banner: { borderWidth: 1, borderColor: 'transparent' },
  link: { fontSize: 14, fontWeight: '600' },
});
