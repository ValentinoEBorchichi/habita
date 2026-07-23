import { useEffect } from 'react';
import { View } from 'react-native';

import { Icon, Modal } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

export interface CreateAlertSuccessModalProps {
  visible: boolean;
  // Se cierra solo a los 2s; también se cierra tocando afuera.
  onClose: () => void;
}

// Confirmación de éxito tras crear una alerta. Se cierra solo a los 2s.
export function CreateAlertSuccessModal({ visible, onClose }: CreateAlertSuccessModalProps) {
  const { colors } = useTheme();

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onClose, 2000);
    return () => clearTimeout(t);
  }, [visible, onClose]);

  return (
    <Modal
      visible={visible}
      title="¡Reporte publicado!"
      message="Tu reporte ya está en el mapa. Gracias por cuidar el barrio."
      onRequestClose={onClose}
    >
      <View style={{ alignItems: 'center' }}>
        <Icon name="confirm" size={48} color={colors.success} />
      </View>
    </Modal>
  );
}
