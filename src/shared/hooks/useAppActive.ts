import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

/** Runs each time the app comes back to the front. Not when it starts. */
export function useAppActive(onActive: () => void): void {
  const handleActive = useEffectEvent(onActive);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') handleActive();
    });
    return () => subscription.remove();
  }, []);
}
