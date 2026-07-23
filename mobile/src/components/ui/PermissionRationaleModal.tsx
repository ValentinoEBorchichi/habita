import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Modal } from './Modal';

export type PermissionKind = 'camera' | 'location' | 'notifications';

export interface PermissionRationaleModalProps {
  visible: boolean;
  kind: PermissionKind;
  // El usuario aceptó → dispara el pedido de permiso del sistema.
  onAllow: () => void;
  // El usuario rechazó la explicación ("Ahora no").
  onDismiss: () => void;
}

const COPY: Record<PermissionKind, { icon: 'camera' | 'location' | 'notifications'; title: string; message: string }> = {
  camera: {
    icon: 'camera',
    title: 'Permití la cámara',
    message: 'Habita usa la cámara solo para que puedas sacarle una foto a lo que querés reportar y sumarla al reporte. La foto es opcional.',
  },
  location: {
    icon: 'location',
    title: 'Permití la ubicación',
    message: 'Usamos tu ubicación para marcar dónde está lo que reportás y avisar a los vecinos cercanos. Si preferís, podés escribir la dirección a mano.',
  },
  notifications: {
    icon: 'notifications',
    title: 'Activá las notificaciones',
    message: 'Te avisamos cuando cambie el estado de un reporte que te importa, o si sos autoridad, cuando aparezca un reporte urgente cerca.',
  },
};

// Explica el porqué del permiso antes del pedido del sistema, para que una negativa
// no sea un callejón sin salida. Se muestra antes de pedir cámara/ubicación.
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
