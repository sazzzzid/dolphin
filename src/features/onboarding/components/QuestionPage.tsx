import type { ComponentRef, ReactElement, ReactNode, RefObject } from 'react';
import { ScrollView, View } from 'react-native';

import { FormError } from '@/shared/components/form/FormError';
import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Text } from '@/shared/components/ui';
import { useErrorText } from '@/shared/hooks';

import { useQuestionFlow } from '../hooks/useQuestionFlow';

type QuestionPageProps = {
  /** For scrolling to the error. */
  ref?: RefObject<ComponentRef<typeof ScrollView> | null>;
  title: string;
  description?: string;
  /** The message of a form error: a translation key. */
  error?: string;
  /** What the text of the error needs, such as the limits. */
  errorValues?: Record<string, string | number>;
  children: ReactNode;
};

/** The part of profile setup that changes with every question. */
export function QuestionPage({
  ref,
  title,
  description,
  error,
  errorValues,
  children,
}: QuestionPageProps): ReactElement {
  const toErrorText = useErrorText();
  const { direction } = useQuestionFlow();

  return (
    <ScrollView
      ref={ref}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerClassName="grow px-4 pb-4 pt-3"
    >
      <SlideIn order={0} direction={direction}>
        <Text variant="h1">{title}</Text>
      </SlideIn>
      {description ? (
        <SlideIn order={1} direction={direction}>
          <Text className="pt-1 text-foreground-secondary">{description}</Text>
        </SlideIn>
      ) : null}
      <SlideIn order={2} direction={direction} isFilling>
        <View className="grow pt-6">{children}</View>
        <FormError message={toErrorText(error, errorValues)} className="pt-3" />
      </SlideIn>
    </ScrollView>
  );
}
