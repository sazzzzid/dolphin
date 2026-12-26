import { AppState, type AppStateStatus } from 'react-native';

import { focusManager } from '@tanstack/react-query';

export function bindQueryFocusManager(): () => void {
  const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });

  return () => {
    subscription.remove();
  };
}
