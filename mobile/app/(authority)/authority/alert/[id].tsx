import { useLocalSearchParams } from 'expo-router';

import { AlertDetailView } from '@/features/alerts/components/AlertDetailView';

// Detalle operativo de la alerta (autoridad). Habilita el cambio de estado; las
// alertas resueltas o falsas bloquean las acciones.
export default function AuthorityAlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AlertDetailView id={id} variant="authority" />;
}
