import type { ReactElement } from 'react';
import { Stack } from 'expo-router';

export default function LinksLayout(): ReactElement {
  return <Stack screenOptions={{ headerShown: false }} />;
}
