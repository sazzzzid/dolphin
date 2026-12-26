import { useNavigationContainerRef } from 'expo-router';

import { motion } from '@/shared/theme';

type ContainerRef = ReturnType<typeof useNavigationContainerRef>;

/** Drops every page under the open one. Nothing changes on screen. */
function forgetEarlierPages(navigation: ContainerRef): void {
  let state = navigation.getRootState();
  while (state) {
    const openRoute = state.routes[state.index];
    if (!openRoute) return;
    if (state.type === 'stack' && state.routes.length > 1) {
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
 * For the end of a flow, so Back can't return into it. Call it right after opening the next page: it
 * waits for the slide, because a page that closes while it is on screen goes blank.
 */
export function useForgetEarlierPages(): () => void {
  const navigation = useNavigationContainerRef();

  // Not cleared on unmount, because the page that calls it is gone by then.
  return () => void setTimeout(() => forgetEarlierPages(navigation), motion.slow);
}
