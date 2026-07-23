import { useRouter } from 'expo-router';
import { FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenError, ScreenHeader } from '@/components/screens';
import { EmptyState, NotificationItem, Skeleton } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

import { useMarkNotificationRead, useNotifications } from '../hooks/useNotifications';
import { toNotificationItemViewModel } from '../mappers';

export interface NotificationCenterScreenProps {
  variant: 'citizen' | 'authority';
}

// Centro de notificaciones in-app: comparte lista + estados con el resto de las
// pantallas (§4.4); las rutas finas de cada rol solo eligen el prefijo del deep link.
export function NotificationCenterScreen({ variant }: NotificationCenterScreenProps) {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const query = useNotifications();
  const markRead = useMarkNotificationRead();

  const items = (query.data ?? []).map(toNotificationItemViewModel);

  const openAlert = (alertId: string, id: string) => {
    if (!items.find((n) => n.id === id)?.read) markRead.mutate(id);
    router.push(variant === 'authority' ? `/authority/alert/${alertId}` : `/alert/${alertId}`);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenHeader title="Notificaciones" />

      {query.status === 'pending' ? (
        <FlatList
          data={[0, 1, 2, 3]}
          keyExtractor={(i) => String(i)}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }}
          renderItem={() => <Skeleton width="100%" height={64} radius={12} />}
        />
      ) : query.status === 'error' ? (
        <ScreenError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.sm, flexGrow: 1 }}
          renderItem={({ item }) => (
            <NotificationItem
              kind={item.kind}
              title={item.title}
              body={item.body}
              timeAgo={item.timeAgo}
              read={item.read}
              onPress={item.alertId ? () => openAlert(item.alertId!, item.id) : undefined}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="notifications"
              title="Sin notificaciones"
              message="Cuando pase algo con tus reportes o alertas seguidas, lo vas a ver acá."
            />
          }
        />
      )}
    </SafeAreaView>
  );
}
