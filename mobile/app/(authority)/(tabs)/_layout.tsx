import { Tabs } from 'expo-router';

import { makeTabBar } from '@/components/screens/RouterTabBar';

// NavBar de autoridad (4 pestañas).
const tabBar = makeTabBar({
  index: { label: 'Panel', icon: 'dashboard' },
  alerts: { label: 'Reportes', icon: 'alerts' },
  map: { label: 'Mapa', icon: 'map' },
  stats: { label: 'Stats', icon: 'stats' },
});

export default function AuthorityTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tabs.Screen name="index" options={{ title: 'Panel' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Reportes' }} />
      <Tabs.Screen name="map" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
    </Tabs>
  );
}
