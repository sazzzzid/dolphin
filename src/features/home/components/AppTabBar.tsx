import { Fragment, type ReactElement } from 'react';
import { View } from 'react-native';

import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ParseKeys } from 'i18next';
import { ChartLine, Dumbbell, House, type LucideIcon, ShoppingBag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckInButton } from './CheckInButton';
import { TabButton } from './TabButton';

/** By the name of the route file. */
const TAB: Partial<Record<string, { icon: LucideIcon; titleKey: ParseKeys<['home']> }>> = {
  home: { icon: House, titleKey: 'tab.home' },
  workouts: { icon: Dumbbell, titleKey: 'tab.workouts' },
  progress: { icon: ChartLine, titleKey: 'tab.progress' },
  shop: { icon: ShoppingBag, titleKey: 'tab.shop' },
};

/** The bottom of every tab: two tabs, the raised Check-in button, and two more tabs. */
export function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps): ReactElement {
  const { t } = useTranslation(['home']);
  const { bottom } = useSafeAreaInsets();
  const middle = state.routes.length / 2;

  const open = (route: (typeof state.routes)[number], isSelected: boolean) => {
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!isSelected && !event.defaultPrevented) navigateToTab(route.key);
  };

  return (
    // Reaches over the page above. Android ignores touches outside of a parent, so the raised part
    // of the button has to lie inside this one.
    <View pointerEvents="box-none" className="-mt-8 pt-8">
      <View style={{ paddingBottom: bottom }} className="border-t border-border bg-background">
        <View accessibilityRole="tablist" className="flex-row pb-2">
          {state.routes.map((route, index) => {
            const tab = TAB[route.name];
            if (!tab) return null;
            const isSelected = index === state.index;
            return (
              <Fragment key={route.key}>
                {index === middle ? <View className="flex-1" /> : null}
                <TabButton
                  icon={tab.icon}
                  title={t(tab.titleKey)}
                  isSelected={isSelected}
                  onPress={() => open(route, isSelected)}
                />
              </Fragment>
            );
          })}
        </View>
      </View>
      <View pointerEvents="box-none" className="absolute inset-x-0 top-0 items-center">
        <CheckInButton />
      </View>
    </View>
  );
}
