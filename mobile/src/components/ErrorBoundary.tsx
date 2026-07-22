import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Banner } from './ui/Banner';
import { Button } from './ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Red de contención para errores de render que React Query no atrapa (no son de red, ej. un
// bug de UI). Sin esto la app queda en pantalla blanca; con esto se ve un error recuperable.
// Clase porque componentDidCatch/getDerivedStateFromError no tienen equivalente en hooks; el
// fallback visual es un componente funcional aparte para poder usar useTheme.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (__DEV__) console.error('[ErrorBoundary]', error, info.componentStack);
  }

  private reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) return <ErrorFallback onRetry={this.reset} />;
    return this.props.children;
  }
}

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { colors, spacing } = useTheme();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <View style={[styles.center, { padding: spacing.lg, gap: spacing.md }]}>
        <Banner
          tone="danger"
          title="Algo salió mal"
          message="La app encontró un error inesperado. Probá de nuevo."
        />
        <Button title="Reintentar" variant="secondary" onPress={onRetry} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
