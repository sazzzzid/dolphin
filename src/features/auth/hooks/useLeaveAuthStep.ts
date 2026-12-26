import { router, useNavigationContainerRef } from 'expo-router';

import { useSessionStore } from '@/core/auth';
import { motion } from '@/shared/theme';

import { startPath } from '../navigation';

type ContainerRef = ReturnType<typeof useNavigationContainerRef>;

/** Drops every page under the open one. Nothing changes on screen. */
function forgetEarlierPages(navigation: ContainerRef): void {
  let state = navigation.getRootState();
  while (state) {
    const openRoute = state.routes[state.index];
    if (!openRoute) return;
    if (state.routes.length > 1) {
      navigation.dispatch({
        type: 'RESET',
        target: state.key,
        payload: { ...state, routes: [openRoute], index: 0 },
      });
    }
    state = openRoute.state as typeof state;
  }
}

/**
 * Leaves a finished step, such as a used link, for sign in, or for the app when someone is signed in.
 * Back can't return to it.
 */
export function useLeaveAuthStep(): () => void {
  const navigation = useNavigationContainerRef();

  return () => {
    router.navigate(startPath(useSessionStore.getState().status === 'signedIn'));
    // After the slide, because a page that closes while it is on screen goes blank. Not cleared on
    // unmount, because this page is gone by then.
    setTimeout(() => forgetEarlierPages(navigation), motion.slow);
  };
}
