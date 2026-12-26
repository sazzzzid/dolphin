import type { ReactElement } from 'react';
import { Pressable, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { haptics } from '@/core/haptics';
import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { cn } from '@/shared/utils/cn';

import { DAYS_PER_WEEK } from '../constants';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  trainingDaysStepFormSchema,
  type TrainingDaysStepFormInput,
  type TrainingDaysStepFormValues,
} from '../schemas/profileSetup.schema';
import { Barbell } from '../components/Barbell';
import { Note } from '../components/Note';
import { QuestionPage } from '../components/QuestionPage';

const DAY_COUNTS = Array.from({ length: DAYS_PER_WEEK }, (_, index) => index + 1);
/** Seven buttons share one row, so larger digits would not fit. */
const MAX_FONT_SCALE = 1.3;

const toDays = (count: number): string => `${count} ${count === 1 ? 'day' : 'days'}`;

type DayButtonProps = { dayCount: number; isSelected: boolean; onPress: () => void };

function DayButton({ dayCount, isSelected, onPress }: DayButtonProps): ReactElement {
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={toDays(dayCount)}
      accessibilityState={{ checked: isSelected }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      {...focusRing}
      className={cn(
        'h-14 flex-1 items-center justify-center rounded-md border border-border bg-surface active:opacity-pressed',
        isSelected && 'border-primary bg-primary',
      )}
    >
      <Text
        variant="h3"
        accessibilityRole="none"
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        className={cn('font-bold', isSelected && 'text-primary-foreground')}
      >
        {dayCount}
      </Text>
    </Pressable>
  );
}

function getNote(dayCount: number): string {
  const restDays = DAYS_PER_WEEK - dayCount;
  return restDays === 0
    ? 'Every day. We’ll make some of them light.'
    : `Leaves ${toDays(restDays)} for rest.`;
}

export function TrainingDaysQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<TrainingDaysStepFormInput, unknown, TrainingDaysStepFormValues>({
    resolver: zodResolver(trainingDaysStepFormSchema),
    defaultValues: { trainingDays: answers.trainingDays ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'trainingDays' });
  const scrollView = useRevealError(field.ref);
  const dayCount = field.value;
  useQuestionForm({
    form,
    schema: trainingDaysStepFormSchema,
    toAnswers: ({ trainingDays }) => ({ trainingDays }),
    toLabel: ({ trainingDays }) => toDays(trainingDays),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title="How many days a week can you train?"
      description="Each day adds a plate."
      error={fieldState.error?.message}
    >
      <Barbell plateCount={dayCount ?? 0} />
      <View accessibilityRole="radiogroup" className="flex-row gap-1.5 pt-6">
        {DAY_COUNTS.map((count) => (
          <DayButton
            key={count}
            dayCount={count}
            isSelected={count === dayCount}
            onPress={() => field.onChange(count)}
          />
        ))}
      </View>
      {dayCount ? (
        <View className="pt-5">
          <Note title={`${toDays(dayCount)} a week`} text={getNote(dayCount)} />
        </View>
      ) : null}
    </QuestionPage>
  );
}
