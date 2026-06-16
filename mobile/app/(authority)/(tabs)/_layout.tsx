import { Tabs } from 'expo-router';

import { makeTabBar } from '@/components/screens/RouterTabBar';

// Authority NavBar (4 tabs) — icons per Foundations §7.5.
const tabBar = makeTabBar({
  index: { label: 'Panel', icon: 'dashboard' },
  alerts: { label: 'Alertas', icon: 'alerts' },
  map: { label: 'Mapa', icon: 'map' },
  stats: { label: 'Stats', icon: 'stats' },
});

export default function AuthorityTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tabs.Screen name="index" options={{ title: 'Panel' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Alertas' }} />
      <Tabs.Screen name="map" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
    </Tabs>
  );
}
