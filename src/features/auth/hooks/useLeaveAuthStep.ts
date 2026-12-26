import { router } from 'expo-router';

import { useSessionStore } from '@/core/auth';
import { useForgetEarlierPages } from '@/shared/hooks';

import { startPath } from '../navigation';

/**
 * Leaves a finished step, such as a used link, for sign in, or for the app when someone is signed in.
 * Back can't return to it.
 */
export function useLeaveAuthStep(): () => void {
  const forgetEarlierPages = useForgetEarlierPages();

  return () => {
    router.navigate(startPath(useSessionStore.getState().status === 'signedIn'));
    forgetEarlierPages();
  };
}
