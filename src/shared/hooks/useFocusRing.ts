import { useState } from 'react';
import type { PressableProps, ViewStyle } from 'react-native';

import { useTheme } from '@/shared/theme';

type FocusRing = Pick<PressableProps, 'onFocus' | 'onBlur' | 'android_ripple'> & {
  style: ViewStyle | undefined;
};

/**
 * Shows which button is selected for people who use a hardware keyboard. Touching never selects one.
 * It is drawn inside the button, so the edge of the screen can't cut it off.
 *
 * The invisible ripple turns off Android's own highlight, a grey box that ignores rounded corners.
 */
export function useFocusRing(): FocusRing {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return {
    onFocus: () => setIsFocused(true),
    onBlur: () => setIsFocused(false),
    android_ripple: { color: 'transparent' },
    style: isFocused
      ? {
          outlineWidth: 2,
          outlineOffset: -2,
          outlineColor: colors.foreground,
          outlineStyle: 'solid',
        }
      : undefined,
  };
}
