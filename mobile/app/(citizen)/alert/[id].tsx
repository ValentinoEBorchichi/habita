import { useLocalSearchParams } from 'expo-router';

import { AlertDetailView } from '@/features/alerts/components/AlertDetailView';
import { useAuth } from '@/features/auth/AuthProvider';

// Detalle de alerta del ciudadano. Las acciones se adaptan al usuario:
// anónimo = solo compartir; registrado = validar / seguir / compartir.
export default function CitizenAlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAnonymous } = useAuth();

  return <AlertDetailView id={id} variant="citizen" mode={isAnonymous ? 'anon' : 'registered'} />;
}
