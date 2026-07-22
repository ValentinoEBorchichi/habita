import { View } from 'react-native';

import { Icon, Modal } from '@/components/ui';
import type { PhotoRejectionReason } from '@/lib/apiError';
import { useTheme } from '@/theme/ThemeProvider';

export interface PhotoRejectedModalProps {
  visible: boolean;
  reason: PhotoRejectionReason | null;
  // "Sacar otra foto": vuelve al paso 1 con el borrador intacto (foto ya descartada).
  onRetakePhoto: () => void;
  // "Continuar sin foto": publica de nuevo, ahora sin foto (sigue siendo opcional).
  onContinueWithoutPhoto: () => void;
}

const COPY: Record<PhotoRejectionReason, string> = {
  NoGps: 'La foto no tiene datos de ubicación (GPS). Sacá otra foto con la ubicación activada, o continuá sin foto.',
  StaleTimestamp: 'La foto no parece haber sido tomada recién (la fecha no coincide). Sacá una foto nueva, o continuá sin foto.',
};

// Rechazo de la validación antifraude del servidor (GPS/frescura del EXIF). Nunca bloquea la
// publicación entera: la foto sigue siendo opcional, siempre hay una salida.
export function PhotoRejectedModal({ visible, reason, onRetakePhoto, onContinueWithoutPhoto }: PhotoRejectedModalProps) {
  const { colors } = useTheme();

  return (
    <Modal
      visible={visible}
      title="No pudimos usar esta foto"
      message={reason ? COPY[reason] : undefined}
      onRequestClose={onContinueWithoutPhoto}
      secondaryAction={{ label: 'Sacar otra foto', onPress: onRetakePhoto, variant: 'tertiary' }}
      primaryAction={{ label: 'Continuar sin foto', onPress: onContinueWithoutPhoto }}
    >
      <View style={{ alignItems: 'center' }}>
        <Icon name="warning" size={40} color={colors.warning} />
      </View>
    </Modal>
  );
}
