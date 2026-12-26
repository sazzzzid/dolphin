import { type ComponentRef, type ReactElement, type ReactNode, useRef } from 'react';
import { Platform, ScrollView, type ScrollViewProps, View } from 'react-native';

import { useKeyboardVisible } from '@/shared/hooks';
import { cn } from '@/shared/utils/cn';

import { KeyboardAvoider } from './KeyboardAvoider';
import { Screen } from './Screen';

const KEYBOARD_DISMISS_MODE = Platform.select<ScrollViewProps['keyboardDismissMode']>({
  ios: 'interactive',
  default: 'on-drag',
});

type ScrollScreenProps = {
  children: ReactNode;
  /** Sits at the bottom, and makes room while the keyboard is open. */
  footer?: ReactNode;
};

/** A page that scrolls when it does not fit, such as a form with the keyboard open. */
export function ScrollScreen({ children, footer }: ScrollScreenProps): ReactElement {
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);
  const isKeyboardVisible = useKeyboardVisible();

  // The main button comes last, so on a small phone this keeps it above the keyboard.
  const showMainButton = () => {
    if (isKeyboardVisible) scrollView.current?.scrollToEnd();
  };

  return (
    <Screen>
      <KeyboardAvoider>
        <ScrollView
          ref={scrollView}
          onLayout={showMainButton}
          contentContainerClassName={cn('grow px-4', isKeyboardVisible && 'pb-2')}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={KEYBOARD_DISMISS_MODE}
        >
          {children}
          {footer && !isKeyboardVisible ? <View className="mt-auto pt-6">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
