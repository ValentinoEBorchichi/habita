import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconKey } from '@/constants/icons';
import { MIN_TOUCH_TARGET } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Typography } from './Typography';

export interface NavTab {
  key: string;
  label: string;
  icon: IconKey;
  badge?: number;
}

export interface NavBarProps {
  /** 3 tabs (citizen) or 4 tabs (authority) — Foundations §8 · TabBar/Navbar. */
  tabs: NavTab[];
  activeKey: string;
  onTabPress: (key: string) => void;
}

/** Bottom tab navigation. Adapts to light/dark via theme tokens. */
export function NavBar({ tabs, activeKey, onTabPress }: NavBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        const color = active ? colors.primary500 : colors.textSecondary;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onTabPress(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            style={styles.tab}
          >
            <View>
              <Icon name={tab.icon} size={22} color={color} />
              {tab.badge ? (
                <View style={[styles.badge, { backgroundColor: colors.danger }]}>
                  <Typography variant="label" colorValue="#FFFFFF">
                    {tab.badge > 9 ? '9+' : String(tab.badge)}
                  </Typography>
                </View>
              ) : null}
            </View>
            <Typography variant="label" colorValue={color}>
              {tab.label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
