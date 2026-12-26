import type { ReactElement } from 'react';

import { Redirect, usePathname } from 'expo-router';

import { useSessionStore } from '@/core/auth';
import { startPath } from '@/features/auth';

export default function IndexRoute(): ReactElement | null {
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');
  const isOpen = usePathname() === '/';

  // A link to a closed page leads here. On the first render the router is still on that page, and
  // would lose the redirect.
  return isOpen ? <Redirect href={startPath(isSignedIn)} /> : null;
}
