import { useLocalSearchParams } from 'expo-router';

import { AlertDetailView } from '@/features/alerts/components/AlertDetailView';
import { useAuth } from '@/features/auth/AuthProvider';

/**
 * Citizen alert detail — shared component (§4.2), reachable from map · alerts ·
 * history and the deep link `habita://alert/{id}`. The action set adapts to the
 * viewer: anon = share only · registered = validate / follow / share.
 */
export default function CitizenAlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAnonymous } = useAuth();

  return <AlertDetailView id={id} variant="citizen" mode={isAnonymous ? 'anon' : 'registered'} />;
}
