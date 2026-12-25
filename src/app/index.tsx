import type { ReactElement } from 'react';
import { Redirect } from 'expo-router';

import { useSessionStore } from '@/core/auth';

export default function IndexRoute(): ReactElement {
  const isSignedIn = useSessionStore((state) => state.status === 'signedIn');

  return <Redirect href={isSignedIn ? '/account' : '/login'} />;
}
