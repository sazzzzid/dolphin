import type { ReactElement } from 'react';

import { Tabs } from 'expo-router/js-tabs';

import { AppHeader, AppTabBar } from '@/features/home';

export default function TabsLayout(): ReactElement {
  return (
    <Tabs
      screenOptions={{ header: () => <AppHeader /> }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="workouts" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="shop" />
    </Tabs>
  );
}
