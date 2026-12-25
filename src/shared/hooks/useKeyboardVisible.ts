import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// iOS says so before the keyboard moves, so the page can move with it. Android only says so after.
const [SHOW, HIDE] =
  Platform.OS === 'ios'
    ? (['keyboardWillShow', 'keyboardWillHide'] as const)
    : (['keyboardDidShow', 'keyboardDidHide'] as const);

export function useKeyboardVisible(): boolean {
  const [isVisible, setIsVisible] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    const show = Keyboard.addListener(SHOW, () => setIsVisible(true));
    const hide = Keyboard.addListener(HIDE, () => setIsVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return isVisible;
}
