import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useHealthCheck } from '@/hooks/useHealthCheck';

export default function HomeScreen() {
  const { data, isLoading, isError, refetch, isFetching } = useHealthCheck();

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Habita</Text>
      <Text style={styles.subtitle}>Fauna urbana · Resistencia, Chaco</Text>

      <View style={styles.statusBox}>
        {isLoading ? (
          <View style={styles.row}>
            <ActivityIndicator color="#1A6B47" />
            <Text style={styles.statusText}>Conectando con el backend…</Text>
          </View>
        ) : isError ? (
          <Text style={[styles.statusText, styles.error]} onPress={() => refetch()}>
            Sin conexión con el backend. Tocá para reintentar.
          </Text>
        ) : (
          <Text style={[styles.statusText, styles.ok]} onPress={() => refetch()}>
            Backend OK · status: {data?.status}
            {isFetching ? ' (actualizando…)' : ''}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F7F9F8',
    padding: 24,
  },
  title: {
    fontSize: 40,
    fontWeight: '800',
    color: '#1A6B47',
  },
  subtitle: {
    fontSize: 14,
    color: '#51635B',
  },
  statusBox: {
    marginTop: 32,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#51635B',
    textAlign: 'center',
  },
  ok: {
    color: '#117A41',
    fontWeight: '600',
  },
  error: {
    color: '#D62828',
    fontWeight: '600',
  },
});
