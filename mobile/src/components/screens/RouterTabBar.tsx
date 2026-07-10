import type { IconKey } from '@/constants/icons';

import { NavBar, type NavTab } from '../ui/NavBar';

export interface TabItemConfig {
  label: string;
  icon: IconKey;
  badge?: number;
}

// Subconjunto de BottomTabBarProps de @react-navigation que realmente usamos.
interface RouterTabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: {
    navigate: (name: string) => void;
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
}

// Construye el tabBar custom para un <Tabs> de expo-router usando el NavBar. Las claves
// de `config` son nombres de archivo de ruta; solo esas rutas aparecen como pestañas.
export function makeTabBar(config: Record<string, TabItemConfig>) {
  return function RouterTabBar({ state, navigation }: RouterTabBarProps) {
    const activeKey = state.routes[state.index]?.name ?? '';

    const tabs: NavTab[] = state.routes
      .filter((route) => config[route.name])
      .map((route) => {
        const item = config[route.name];
        return { key: route.name, label: item.label, icon: item.icon, badge: item.badge };
      });

    const onTabPress = (key: string) => {
      const route = state.routes.find((r) => r.name === key);
      if (!route) return;
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (key !== activeKey && !event.defaultPrevented) navigation.navigate(key);
    };

    return <NavBar tabs={tabs} activeKey={activeKey} onTabPress={onTabPress} />;
  };
}
