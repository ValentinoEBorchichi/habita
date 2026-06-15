import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ControlledTextField } from '@/components/ui/ControlledTextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLoginLockout } from '@/features/auth/hooks/useLoginLockout';
import { loginSchema, type LoginValues } from '@/features/auth/schemas';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

export default function LoginScreen() {
  const { colors, spacing } = useTheme();
  const { signIn } = useAuth();
  const { isLocked, remainingSeconds, recordFailure, reset } = useLoginLockout();
  const [serverError, setServerError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await signIn(values.email.trim(), values.password);
      await reset();
      // Role-based routing is handled by the root layout once the profile loads.
    } catch (error) {
      await recordFailure();
      setServerError(getApiErrorMessage(error, 'Credenciales inválidas.'));
    }
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={[styles.content, { padding: spacing.lg, gap: spacing.md }]}>
          <View style={{ gap: spacing.xs }}>
            <Text style={[styles.title, { color: colors.primary500 }]}>Ingresar</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Entrá a tu cuenta de Habita.
            </Text>
          </View>

          <ControlledTextField
            control={control}
            name="email"
            label="Email"
            placeholder="tu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLocked}
          />
          <ControlledTextField
            control={control}
            name="password"
            label="Contraseña"
            placeholder="••••••••"
            secureTextEntry
            editable={!isLocked}
          />

          {isLocked ? (
            <Text style={[styles.notice, { color: colors.danger }]}>
              Demasiados intentos. Probá de nuevo en {Math.floor(remainingSeconds / 60)}:
              {String(remainingSeconds % 60).padStart(2, '0')}.
            </Text>
          ) : serverError ? (
            <Text style={[styles.notice, { color: colors.danger }]}>{serverError}</Text>
          ) : null}

          <Button
            title="Ingresar"
            onPress={onSubmit}
            loading={formState.isSubmitting}
            disabled={isLocked}
          />

          <View style={[styles.links, { marginTop: spacing.sm }]}>
            <Link href="/(auth)/forgot-password" style={[styles.link, { color: colors.secondary }]}>
              ¿Olvidaste tu contraseña?
            </Link>
            <Link href="/(auth)/register" style={[styles.link, { color: colors.primary500 }]}>
              Crear cuenta
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 14 },
  notice: { fontSize: 13, fontWeight: '500' },
  links: { gap: 12, alignItems: 'center' },
  link: { fontSize: 14, fontWeight: '600' },
});
