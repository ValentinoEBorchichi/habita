import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { ControlledTextField } from '@/components/ui/ControlledTextField';
import { VerificationCodeView } from '@/features/auth/components/VerificationCodeView';
import { useAuth } from '@/features/auth/AuthProvider';
import { phoneSchema, type PhoneValues } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Reportar sin cuenta (A4) → verificación mínima de identidad por teléfono (agt.md §15).
 * Paso 1: pedir teléfono → SMS con código (mock en dev). Paso 2: VerificationCodeView →
 * al verificar, abre la sesión guest (JWT con el teléfono) y entra al mapa.
 */
export default function PhoneVerifyScreen() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { verifyGuestPhone } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState('');
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<PhoneValues>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' },
  });

  const onRequest = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const p = values.phone.trim();
      await authService.requestGuestCode(p);
      setPhone(p);
      setStep(2);
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'No pudimos enviar el código.'));
    }
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { padding: spacing.lg, gap: spacing.md }]}>
          <View style={{ gap: spacing.xs }}>
            <Text style={[styles.step, { color: colors.textSecondary }]}>Paso {step} de 2</Text>
            <Text style={[styles.title, { color: colors.primary500 }]}>Verificá tu teléfono</Text>
          </View>

          {step === 1 ? (
            <>
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Para reportar sin cuenta necesitamos verificar tu teléfono. Te enviamos un código
                por SMS.
              </Text>
              <ControlledTextField
                control={form.control}
                name="phone"
                label="Teléfono"
                placeholder="+54 9 362 000 0000"
                keyboardType="phone-pad"
                autoComplete="tel"
              />
              {serverError ? (
                <Text style={[styles.notice, { color: colors.danger }]}>{serverError}</Text>
              ) : null}
              <Button title="Enviar código" onPress={onRequest} loading={form.formState.isSubmitting} />
            </>
          ) : (
            <VerificationCodeView
              channel="phone"
              destination={phone}
              onVerify={async (code) => {
                await verifyGuestPhone(phone, code);
                router.replace('/(citizen)/(tabs)');
              }}
              onResend={() => authService.requestGuestCode(phone)}
            />
          )}

          <Link href="/(auth)/login" style={[styles.link, { color: colors.secondary }]}>
            Ya tengo cuenta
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
