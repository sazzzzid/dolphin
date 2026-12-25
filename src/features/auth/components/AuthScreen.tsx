import { type ComponentRef, type ReactElement, type ReactNode, useRef } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { KeyboardAvoider } from '@/shared/components/layout/KeyboardAvoider';
import { Screen } from '@/shared/components/layout/Screen';
import { useKeyboardVisible } from '@/shared/hooks';
import { cn } from '@/shared/utils/cn';

type AuthScreenProps = {
  children: ReactNode;
  /** Sits at the bottom, and makes room while the keyboard is open. */
  footer?: ReactNode;
};

/** The scrolling page behind every signed-out screen. */
export function AuthScreen({ children, footer }: AuthScreenProps): ReactElement {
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
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {children}
          {footer && !isKeyboardVisible ? <View className="mt-auto pt-6">{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoider>
    </Screen>
  );
}
