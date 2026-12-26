import { useEffect, useState } from 'react';

import { router, useSegments } from 'expo-router';

import { motion } from '@/shared/theme';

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
  const isChanging = wasSignedIn !== isSignedIn;
  const isOnOldPage = isChanging && group === (isSignedIn ? '(auth)' : '(app)');

  useEffect(() => {
    if (!isChanging) return;
    if (isOnOldPage) {
      router.push(startPath(isSignedIn));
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
