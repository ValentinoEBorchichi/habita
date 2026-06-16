import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';

/**
 * Full-screen error state (§4.4): red banner + "Reintentar". When the failure is
 * a network error it switches to the amber offline tone.
 */
export function ScreenError({
  error,
  onRetry,
  title,
}: {
  error?: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const { spacing } = useTheme();
  const offline = isNetworkError(error);

  return (
    <View style={[styles.center, { padding: spacing.lg, gap: spacing.md }]}>
      <Banner
        tone={offline ? 'warning' : 'danger'}
        title={title ?? (offline ? 'Sin conexión' : 'No pudimos cargar la información')}
        message={
          offline
            ? 'Revisá tu conexión a internet e intentá de nuevo.'
            : 'Ocurrió un error al contactar el servidor.'
        }
      />
      {onRetry ? <Button title="Reintentar" variant="secondary" iconLeft="inProgress" onPress={onRetry} /> : null}
    </View>
  );
}

/**
 * Inline "working from cache" notice shown above stale content when a refetch
 * failed offline (§4.4: lista cacheada + badge "Última actualización").
 */
export function OfflineNotice({ lastUpdated }: { lastUpdated?: string }) {
  return (
    <Banner
      tone="warning"
      icon="info"
      title="Sin conexión"
      message={lastUpdated ? `Última actualización: ${lastUpdated}` : 'Mostrando datos guardados.'}
    />
  );
}

/** GPS-unavailable banner for the map (§4.4 / §5.1). Never blocks the screen. */
export function GpsNotice({ onRetry }: { onRetry?: () => void }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Banner
        tone="warning"
        icon="location"
        title="GPS no disponible"
        message="No pudimos ubicarte. El mapa se muestra sin tu posición."
      />
      {onRetry ? (
        <Button title="Reintentar ubicación" variant="tertiary" onPress={onRetry} />
      ) : null}
    </View>
  );
}

interface QueryStatesProps {
  /** TanStack Query status. */
  status: 'pending' | 'error' | 'success';
  error?: unknown;
  /** Whether cached/stale data is available despite an error. */
  hasData?: boolean;
  isEmpty?: boolean;
  onRetry?: () => void;
  skeleton: ReactNode;
  empty?: ReactNode;
  children: ReactNode;
}

/**
 * Centralizes the loading / loaded / empty / error decision (§4.4) so every
 * screen renders states consistently. Offline-with-cache is handled by the
 * screen itself (it still shows `children` + an OfflineNotice).
 */
export function QueryStates({
  status,
  error,
  hasData = false,
  isEmpty = false,
  onRetry,
  skeleton,
  empty,
  children,
}: QueryStatesProps) {
  if (status === 'pending' && !hasData) return <>{skeleton}</>;
  if (status === 'error' && !hasData) {
    return (
      <ScrollView contentContainerStyle={styles.fill}>
        <ScreenError error={error} onRetry={onRetry} />
      </ScrollView>
    );
  }
  if (isEmpty && empty) return <>{empty}</>;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fill: { flexGrow: 1, justifyContent: 'center' },
});
