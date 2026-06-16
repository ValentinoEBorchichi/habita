import { Tabs } from 'expo-router';

import { makeTabBar } from '@/components/screens/RouterTabBar';

// Citizen NavBar (3 tabs) — icons per Foundations §7.5.
const tabBar = makeTabBar({
  index: { label: 'Mapa', icon: 'map' },
  alerts: { label: 'Alertas', icon: 'alerts' },
  profile: { label: 'Perfil', icon: 'profile' },
});

export default function CitizenTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={tabBar}>
      <Tabs.Screen name="index" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="alerts" options={{ title: 'Alertas' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
