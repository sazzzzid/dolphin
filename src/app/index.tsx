import { Redirect, usePathname } from 'expo-router';

import { startPath } from '@/features/auth';
import { useProfileLoading } from '@/features/profile';

import type { ReactElement } from 'react';

export default function IndexRoute(): ReactElement | null {
  const { getStart } = useProfileLoading();
  const isOpen = usePathname() === '/';

  // A link to a closed page leads here. On the first render the router is still on that page, and
  // would lose the redirect.
  return isOpen ? <Redirect href={startPath(getStart())} /> : null;
}
