import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Typography } from '@/components/ui/Typography';
import { useCooldown } from '@/hooks/useCooldown';
import { getApiErrorMessage } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

export interface VerificationCodeViewProps {
  /** Drives the copy: "a tu teléfono" vs "a tu email". */
  channel: 'phone' | 'email';
  /** Destination shown to the user, e.g. "+54 9 362…" or "ana@mail.com". */
  destination: string;
  /** Validate the 6-digit code. Resolve = success (caller navigates); reject = error is shown. */
  onVerify: (code: string) => Promise<void>;
  /** Re-request a code; called by "Reenviar" once the cooldown elapses. */
  onResend: () => Promise<void>;
  /** Seconds the resend stays disabled after each send. Default 60. */
  resendCooldownSec?: number;
}

/**
 * Shared 6-digit verification screen reused by the phone (guest) and email (register) flows
 * (agt.md §15). Pure UI: the parent owns the request/verify side effects via the callbacks.
 */
export function VerificationCodeView({
  channel,
  destination,
  onVerify,
  onResend,
  resendCooldownSec = 60,
}: VerificationCodeViewProps) {
  const { colors, spacing } = useTheme();
  const cooldown = useCooldown(resendCooldownSec);

  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const target = channel === 'phone' ? 'teléfono' : 'email';
  const canVerify = /^[0-9]{6}$/.test(code) && !verifying;

  // A code was just sent right before this view appears → arm the resend cooldown.
  useEffect(() => {
    cooldown.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerify = async () => {
    setError(null);
    setVerifying(true);
    try {
      await onVerify(code);
    } catch (e) {
      setError(getApiErrorMessage(e, 'El código es incorrecto.'));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown.remaining > 0) return;
    setError(null);
    setCode('');
    try {
      await onResend();
      cooldown.start();
    } catch (e) {
      setError(getApiErrorMessage(e, 'No pudimos reenviar el código.'));
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Typography variant="body" color="secondary">
        Te enviamos un código de 6 dígitos a tu {target}:{' '}
        <Typography variant="bodyMed">{destination}</Typography>
      </Typography>

      <Input
        label="Código"
        placeholder="000000"
        value={code}
        onChangeText={(t) => setCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        error={error ?? undefined}
      />

      <Button title="Verificar" onPress={handleVerify} disabled={!canVerify} loading={verifying} />

      <View style={styles.resendRow}>
        <Text style={[styles.resend, { color: colors.textSecondary }]}>¿No te llegó? </Text>
        <Text
          onPress={handleResend}
          style={[
            styles.resend,
            styles.resendAction,
            { color: cooldown.remaining > 0 ? colors.textDisabled : colors.secondary },
          ]}
        >
          {cooldown.remaining > 0 ? `Reenviar en ${cooldown.remaining}s` : 'Reenviar código'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  resend: { fontSize: 14 },
  resendAction: { fontWeight: '600' },
});
