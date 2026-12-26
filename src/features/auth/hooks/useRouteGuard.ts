import { useEffect, useEffectEvent, useState } from 'react';

import { router, useSegments } from 'expo-router';

import { motion } from '@/shared/theme';
import { useProfileLoading } from '@/features/profile';

import { startPath } from '../navigation';

type RouteGuard = {
  canOpenApp: boolean;
  canOpenSignIn: boolean;
};

/**
 * Decides which pages may be open. When someone signs in or out, the new page first slides over the
 * old one, and only then the old pages close. Closing a page that is still on screen makes it blank
 * before the slide starts.
 */
export function useRouteGuard(isSignedIn: boolean): RouteGuard {
  const [wasSignedIn, setWasSignedIn] = useState(isSignedIn);
  const [group] = useSegments();
  const { getStart } = useProfileLoading();
  const isChanging = wasSignedIn !== isSignedIn;
  const isOnOldPage = isChanging && group === (isSignedIn ? '(auth)' : '(app)');

  const openStart = useEffectEvent(() => router.push(startPath(isSignedIn ? getStart() : null)));

  useEffect(() => {
    if (!isChanging) return;
    if (isOnOldPage) {
      openStart();
      return;
    }
    const timer = setTimeout(() => setWasSignedIn(isSignedIn), motion.slow);
    return () => clearTimeout(timer);
  }, [isChanging, isOnOldPage, isSignedIn]);

  return {
    canOpenApp: isSignedIn || wasSignedIn,
    canOpenSignIn: !isSignedIn || !wasSignedIn,
  };
}
