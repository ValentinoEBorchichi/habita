import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

// Landing route. The root layout redirects to (citizen) or (authority) by role
// once the session is resolved; this is only shown during that brief bootstrap.
export default function IndexScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text style={[styles.title, { color: colors.primary500 }]}>Habita</Text>
      <ActivityIndicator color={colors.primary500} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  title: { fontSize: 40, fontWeight: '800' },
});
