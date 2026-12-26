import type { ReactElement } from 'react';

import { Stack } from 'expo-router';

import { SLIDING_PAGES } from '@/shared/constants/navigation';

export default function LinksLayout(): ReactElement {
  return <Stack screenOptions={SLIDING_PAGES} />;
}
