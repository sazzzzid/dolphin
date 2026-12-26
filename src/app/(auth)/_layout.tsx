import type { ReactElement } from 'react';

import { Stack } from 'expo-router';

import { SLIDING_PAGES } from '@/shared/constants/navigation';

export default function AuthLayout(): ReactElement {
  return (
    <Stack screenOptions={SLIDING_PAGES}>
      {/* From the other side, because every way to this page goes back. */}
      <Stack.Screen name="login" options={{ animation: 'ios_from_left' }} />
    </Stack>
  );
}
