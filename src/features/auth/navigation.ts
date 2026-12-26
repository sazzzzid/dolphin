import { type Href, router } from 'expo-router';

import type { ProfileStart } from '@/features/profile';

/** The first page. `start` is `null` for someone who isn't signed in. */
export function startPath(start: ProfileStart | null): Href {
  switch (start?.page) {
    case undefined:
      return '/login';
    case 'home':
      return '/home';
    case 'gym':
      return '/join-gym';
    case 'setup':
      return { pathname: '/profile-setup/[step]', params: { step: start.step } };
  }
}

/** Returns to the login screen that is already open, with what was typed. */
export function returnToSignIn(): void {
  router.dismissTo('/login');
}
