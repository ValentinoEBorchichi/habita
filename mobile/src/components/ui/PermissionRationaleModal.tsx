import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Modal } from './Modal';

export type PermissionKind = 'camera' | 'location';

export interface PermissionRationaleModalProps {
  visible: boolean;
  kind: PermissionKind;
  /** User accepted → trigger the OS permission prompt. */
  onAllow: () => void;
  /** User declined the rationale ("Ahora no"). */
  onDismiss: () => void;
}

const COPY: Record<PermissionKind, { icon: 'camera' | 'location'; title: string; message: string }> = {
  camera: {
    icon: 'camera',
    title: 'Permití la cámara',
    message: 'Habita usa la cámara solo para que puedas sacarle una foto al animal y sumarla al reporte. La foto es opcional.',
  },
  location: {
    icon: 'location',
    title: 'Permití la ubicación',
    message: 'Usamos tu ubicación para marcar dónde viste al animal y avisar a los vecinos cercanos. Si preferís, podés escribir la dirección a mano.',
  },
};

/**
 * Contextual permission rationale (§5.1): explains why before the OS prompt, so a
 * denial never feels like a dead end. Shown before requesting camera/location.
 */
export function PermissionRationaleModal({ visible, kind, onAllow, onDismiss }: PermissionRationaleModalProps) {
  const { colors } = useTheme();
  const copy = COPY[kind];

  return (
    <Modal
      visible={visible}
      title={copy.title}
      message={copy.message}
      onRequestClose={onDismiss}
      primaryAction={{ label: 'Permitir', onPress: onAllow }}
      secondaryAction={{ label: 'Ahora no', onPress: onDismiss, variant: 'tertiary' }}
    >
      <View style={{ alignItems: 'center' }}>
        <Icon name={copy.icon} size={40} color={colors.primary500} />
      </View>
    </Modal>
  );
}
