import { BackHandler } from 'react-native';

import { useFocusEffect } from 'expo-router';

/** For a step inside a screen, not a route. Without it, Android's Back button would close the app. */
export function useHardwareBack(onBack: () => void): void {
  useFocusEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  });
}
