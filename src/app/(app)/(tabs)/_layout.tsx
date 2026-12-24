import type { ReactElement } from 'react';
import { Tabs } from 'expo-router/js-tabs';

export default function TabsLayout(): ReactElement {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="workouts" options={{ title: 'Workouts' }} />
    </Tabs>
  );
}
