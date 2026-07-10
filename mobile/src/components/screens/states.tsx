import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { isNetworkError } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

import { Banner } from '../ui/Banner';
import { Button } from '../ui/Button';

// Estado de error a pantalla completa: banner rojo + "Reintentar". Si es error de
// red, cambia al tono ámbar de sin conexión.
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

// Aviso de "mostrando datos guardados" sobre contenido viejo cuando falla una
// recarga estando sin conexión.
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

// Banner de GPS no disponible para el mapa. Nunca bloquea la pantalla.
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
  status: 'pending' | 'error' | 'success';
  error?: unknown;
  // Si hay datos cacheados disponibles a pesar del error.
  hasData?: boolean;
  isEmpty?: boolean;
  onRetry?: () => void;
  skeleton: ReactNode;
  empty?: ReactNode;
  children: ReactNode;
}

// Centraliza la decisión de cargando / cargado / vacío / error para que todas las
// pantallas rendericen los estados igual.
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
