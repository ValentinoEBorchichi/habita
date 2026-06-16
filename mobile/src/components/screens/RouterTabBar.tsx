import type { IconKey } from '@/constants/icons';

import { NavBar, type NavTab } from '../ui/NavBar';

export interface TabItemConfig {
  label: string;
  icon: IconKey;
  badge?: number;
}

/** Structural subset of @react-navigation's BottomTabBarProps we actually use. */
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

/**
 * Builds the custom `tabBar` for an expo-router `<Tabs>` that renders the
 * Fase-3 `NavBar` (Lucide icons §7.5, active route highlighted). `config` keys
 * are route file names; only listed routes appear as tabs.
 */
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
