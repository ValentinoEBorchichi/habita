import { useLocalSearchParams } from 'expo-router';

import { AlertDetailView } from '@/features/alerts/components/AlertDetailView';

/**
 * Operational alert detail (authority). Reachable from dashboard · alerts · map
 * and the deep link `habita://authority/alert/{id}`. Enables the change-status
 * flow; resolved/false alerts lock the actions (§4.4).
 */
export default function AuthorityAlertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AlertDetailView id={id} variant="authority" />;
}
