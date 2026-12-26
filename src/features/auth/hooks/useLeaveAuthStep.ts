import { router } from 'expo-router';

import { useSessionStore } from '@/core/auth';
import { useForgetEarlierPages } from '@/shared/hooks';
import { useProfileLoading } from '@/features/profile';

import { startPath } from '../navigation';

/**
 * Leaves a finished step, such as a used link, for sign in, or for the app when someone is signed in.
 * Back can't return to it.
 */
export function useLeaveAuthStep(): () => void {
  const forgetEarlierPages = useForgetEarlierPages();
  const { getStart } = useProfileLoading();

  return () => {
    const isSignedIn = useSessionStore.getState().status === 'signedIn';
    router.navigate(startPath(isSignedIn ? getStart() : null));
    forgetEarlierPages();
  };
}
