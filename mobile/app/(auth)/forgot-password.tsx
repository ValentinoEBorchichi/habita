import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ControlledTextField } from '@/components/ui/ControlledTextField';
import { authService } from '@/features/auth/services/authService';
import {
  forgotEmailSchema,
  resetSchema,
  type ForgotEmailValues,
  type ResetValues,
} from '@/features/auth/schemas';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

export default function ForgotPasswordScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);

  const emailForm = useForm<ForgotEmailValues>({
    resolver: zodResolver(forgotEmailSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: '', newPassword: '', confirmPassword: '' },
  });

  const onRequest = emailForm.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await authService.forgotPassword(values.email.trim());
      setEmail(values.email.trim());
      setStep(2); // Always advance: the backend never reveals if the email exists.
    } catch (error) {
      setServerError(getApiErrorMessage(error));
    }
  });

  const onReset = resetForm.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await authService.resetPassword(email, values.token.trim(), values.newPassword);
      setStep(3);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'No se pudo restablecer la contraseña.'));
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
            <Text style={[styles.step, { color: colors.textSecondary }]}>Paso {step} de 3</Text>
            <Text style={[styles.title, { color: colors.primary500 }]}>Recuperar contraseña</Text>
          </View>

          {step === 1 ? (
            <>
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Ingresá tu email y te enviamos un código para restablecerla.
              </Text>
              <ControlledTextField
                control={emailForm.control}
                name="email"
                label="Email"
                placeholder="tu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              {serverError ? (
                <Text style={[styles.notice, { color: colors.danger }]}>{serverError}</Text>
              ) : null}
              <Button title="Enviar código" onPress={onRequest} loading={emailForm.formState.isSubmitting} />
            </>
          ) : step === 2 ? (
            <>
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Pegá el código que te enviamos a {email} y elegí una contraseña nueva.
              </Text>
              <ControlledTextField
                control={resetForm.control}
                name="token"
                label="Código del email"
                placeholder="Código de recuperación"
                autoCapitalize="none"
                multiline
              />
              <ControlledTextField
                control={resetForm.control}
                name="newPassword"
                label="Nueva contraseña"
                placeholder="Mínimo 8 caracteres"
                secureTextEntry
              />
              <ControlledTextField
                control={resetForm.control}
                name="confirmPassword"
                label="Repetir contraseña"
                placeholder="••••••••"
                secureTextEntry
              />
              {serverError ? (
                <Text style={[styles.notice, { color: colors.danger }]}>{serverError}</Text>
              ) : null}
              <Button title="Restablecer" onPress={onReset} loading={resetForm.formState.isSubmitting} />
            </>
          ) : (
            <>
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                ¡Listo! Tu contraseña se actualizó. Ya podés ingresar con la nueva.
              </Text>
              <Button title="Ir a ingresar" onPress={() => router.replace('/(auth)/login')} />
            </>
          )}

          <Link href="/(auth)/login" style={[styles.link, { color: colors.secondary }]}>
            Volver a ingresar
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  step: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 21 },
  notice: { fontSize: 13, fontWeight: '500' },
  link: { fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 8 },
});
