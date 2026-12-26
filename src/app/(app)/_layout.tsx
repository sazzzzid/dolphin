import type { ReactElement } from 'react';

import { Stack } from 'expo-router';

import { SLIDING_PAGES } from '@/shared/constants/navigation';
import { TypefaceContext } from '@/shared/theme';

export default function AppLayout(): ReactElement {
  return (
    <TypefaceContext value="brand">
      <Stack screenOptions={SLIDING_PAGES} />
    </TypefaceContext>
  );
}
