import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ControlledTextField } from '@/components/ui/ControlledTextField';
import { Icon } from '@/components/ui/Icon';
import { Typography } from '@/components/ui/Typography';
import { VerificationCodeView } from '@/features/auth/components/VerificationCodeView';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  registerStep1Schema,
  registerStep2Schema,
  type RegisterStep1Values,
  type RegisterStep2Values,
} from '@/features/auth/schemas';
import { authService, type SignUpInput } from '@/features/auth/services/authService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

export default function RegisterScreen() {
  const { colors, spacing } = useTheme();
  const { signUp } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [credentials, setCredentials] = useState<RegisterStep1Values | null>(null);
  const [pending, setPending] = useState<SignUpInput | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const step1 = useForm<RegisterStep1Values>({
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const step2 = useForm<RegisterStep2Values>({
    resolver: zodResolver(registerStep2Schema),
    defaultValues: { displayName: '', zone: '' },
  });

  // Live password rules (B3) — mirror the backend Identity policy (see schemas.ts):
  // 8+ caracteres · minúscula · mayúscula · número · carácter especial.
  const password = step1.watch('password') ?? '';

  const onStep1 = step1.handleSubmit((values) => {
    setCredentials(values);
    setStep(2);
  });

  // Step 2 no longer creates the account: it sends the email code (verificación de identidad,
  // agt.md §15) and advances to step 3. The account is created after the code is verified.
  const onStep2 = step2.handleSubmit(async (values) => {
    if (!credentials) return;
    setServerError(null);
    const input: SignUpInput = {
      email: credentials.email.trim(),
      password: credentials.password,
      displayName: values.displayName.trim(),
      zone: values.zone?.trim() || undefined,
    };
    try {
      await authService.requestRegisterCode(input.email);
      setPending(input);
      setStep(3);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'No se pudo enviar el código.'));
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
            <Text style={[styles.title, { color: colors.primary500 }]}>
              {step === 1 ? 'Crear cuenta' : step === 2 ? 'Tu perfil' : 'Verificá tu email'}
            </Text>
          </View>

          {step === 1 ? (
            <View key="step1" style={{ gap: spacing.md }}>
              <ControlledTextField
                control={step1.control}
                name="email"
                label="Email"
                placeholder="tu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <ControlledTextField
                control={step1.control}
                name="password"
                label="Contraseña"
                placeholder="Mínimo 8 caracteres"
                type="password"
              />
              <View style={styles.rules}>
                <PasswordRule met={password.length >= 8} label="8+ caracteres" />
                <PasswordRule met={/[a-z]/.test(password)} label="1 minúscula" />
                <PasswordRule met={/[A-Z]/.test(password)} label="1 mayúscula" />
                <PasswordRule met={/\d/.test(password)} label="1 número" />
                <PasswordRule met={/[^A-Za-z0-9]/.test(password)} label="1 carácter especial" />
              </View>
              <ControlledTextField
                control={step1.control}
                name="confirmPassword"
                label="Repetir contraseña"
                placeholder="••••••••"
                type="password"
              />
              <Button title="Continuar" onPress={onStep1} />
            </View>
          ) : step === 2 ? (
            <View key="step2" style={{ gap: spacing.md }}>
              <ControlledTextField
                control={step2.control}
                name="displayName"
                label="Nombre para mostrar"
                placeholder="Cómo te ven los demás"
              />
              <ControlledTextField
                control={step2.control}
                name="zone"
                label="Zona (opcional)"
                placeholder="Tu barrio o zona"
              />
              {serverError ? (
                <Text style={[styles.notice, { color: colors.danger }]}>{serverError}</Text>
              ) : null}
              <Button
                title="Continuar"
                onPress={onStep2}
                loading={step2.formState.isSubmitting}
              />
              <Button title="Volver" variant="tertiary" onPress={() => setStep(1)} />
            </View>
          ) : (
            <View key="step3" style={{ gap: spacing.md }}>
              <VerificationCodeView
                channel="email"
                destination={pending?.email ?? ''}
                onVerify={async (code) => {
                  if (!pending) return;
                  // On success the root navigator routes to (citizen) once the profile loads.
                  await signUp(pending, code);
                }}
                onResend={() => authService.requestRegisterCode(pending?.email ?? '')}
              />
              <Button title="Volver" variant="tertiary" onPress={() => setStep(2)} />
            </View>
          )}

          <Link href="/(auth)/login" style={[styles.link, { color: colors.secondary }]}>
            Ya tengo cuenta
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rule}>
      {met ? (
        <Icon name="confirm" size={14} color={colors.success} />
      ) : (
        <View style={[styles.ruleDot, { borderColor: colors.textDisabled }]} />
      )}
      <Typography variant="caption" colorValue={met ? colors.success : colors.textSecondary}>
        {label}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  step: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '700' },
  notice: { fontSize: 13, fontWeight: '500' },
  link: { fontSize: 14, fontWeight: '600', textAlign: 'center', marginTop: 8 },
  rules: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8, marginTop: -4 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
});
