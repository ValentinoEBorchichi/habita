import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

export interface CreateAlertFooterProps {
  step: 1 | 2 | 3;
  // El paso 2 requiere elegir una categoría antes de continuar.
  canContinue: boolean;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

// Navegación por pasos del CreateAlertBottomSheet (Atrás/Omitir/Siguiente/Publicar).
export function CreateAlertFooter({ step, canContinue, submitting, onBack, onNext, onSubmit }: CreateAlertFooterProps) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.footer, { gap: spacing.sm }]}>
      {step === 1 ? (
        <>
          <View style={styles.col}>
            <Button title="Omitir" variant="tertiary" onPress={onNext} fullWidth />
          </View>
          <View style={styles.col}>
            <Button title="Siguiente" onPress={onNext} fullWidth />
          </View>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <View style={styles.col}>
            <Button title="Atrás" variant="tertiary" onPress={onBack} fullWidth />
          </View>
          <View style={styles.col}>
            <Button title="Siguiente" onPress={onNext} disabled={!canContinue} fullWidth />
          </View>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <View style={styles.col}>
            <Button title="Atrás" variant="tertiary" onPress={onBack} fullWidth />
          </View>
          <View style={styles.col}>
            <Button title="Publicar reporte" loading={submitting} onPress={onSubmit} fullWidth />
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', marginTop: 8 },
  col: { flex: 1 },
});
