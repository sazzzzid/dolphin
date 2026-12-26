import type { ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Keeps content above the keyboard. Use it directly inside `Screen`. Android needs it too: its
 * window no longer gets smaller when the keyboard opens.
 */
export function KeyboardAvoider({ children }: { children: ReactNode }): ReactElement {
  const { top } = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} className="flex-1">
      {children}
    </KeyboardAvoidingView>
  );
}
