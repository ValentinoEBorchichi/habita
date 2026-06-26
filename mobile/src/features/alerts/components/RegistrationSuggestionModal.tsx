import { Modal } from '@/components/ui';

export interface RegistrationSuggestionModalProps {
  visible: boolean;
  /** "Crear cuenta" → registration (F5). */
  onCreateAccount: () => void;
  /** "Seguir como invitado" → dismiss. */
  onDismiss: () => void;
}

/**
 * Shown to anonymous reporters right after a successful alert (mockup): a soft
 * nudge to register so they can validate, follow and keep their history (§9).
 * Never blocks — the report is already saved.
 */
export function RegistrationSuggestionModal({
  visible,
  onCreateAccount,
  onDismiss,
}: RegistrationSuggestionModalProps) {
  return (
    <Modal
      visible={visible}
      title="¡Gracias por reportar!"
      message="Creá tu cuenta para seguir tu alerta, confirmar reportes de vecinos y sumar reputación. Tu reporte ya quedó guardado."
      onRequestClose={onDismiss}
      primaryAction={{ label: 'Crear cuenta', onPress: onCreateAccount }}
      secondaryAction={{ label: 'Seguir como invitado', onPress: onDismiss, variant: 'tertiary' }}
    />
  );
}
