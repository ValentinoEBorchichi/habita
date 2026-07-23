import { Tabs } from 'expo-router';

import { makeTabBar } from '@/components/screens/RouterTabBar';

// NavBar del ciudadano (3 pestañas).
const tabBar = makeTabBar({
  index: { label: 'Mapa', icon: 'map' },
  alerts: { label: 'Reportes', icon: 'alerts' },
  profile: { label: 'Perfil', icon: 'profile' },
});

export default function CitizenTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tabs.Screen name="index" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Reportes' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
