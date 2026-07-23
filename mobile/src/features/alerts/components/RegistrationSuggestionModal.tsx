import { Modal } from '@/components/ui';

export interface RegistrationSuggestionModalProps {
  visible: boolean;
  // "Crear cuenta" → registro.
  onCreateAccount: () => void;
  // "Seguir como invitado" → cierra.
  onDismiss: () => void;
}

// Se muestra a los reportantes anónimos tras crear una alerta: sugiere registrarse
// para validar, seguir y sumar reputación. Nunca bloquea; el reporte ya quedó guardado.
export function RegistrationSuggestionModal({
  visible,
  onCreateAccount,
  onDismiss,
}: RegistrationSuggestionModalProps) {
  return (
    <Modal
      visible={visible}
      title="¡Gracias por reportar!"
      message="Creá tu cuenta para seguir tu reporte, confirmar reportes de vecinos y sumar reputación. Tu reporte ya quedó guardado."
      onRequestClose={onDismiss}
      primaryAction={{ label: 'Crear cuenta', onPress: onCreateAccount }}
      secondaryAction={{ label: 'Seguir como invitado', onPress: onDismiss, variant: 'tertiary' }}
    />
  );
}
