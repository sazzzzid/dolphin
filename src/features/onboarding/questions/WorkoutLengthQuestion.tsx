import type { ReactElement } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';

import { FIRST_SHOWN_WORKOUT_MINUTES, WORKOUT_SCALE } from '../constants';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import {
  workoutLengthStepFormSchema,
  type WorkoutLengthStepFormValues,
} from '../schemas/profileSetup.schema';
import { MinutesRing } from '../components/MinutesRing';
import { QuestionPage } from '../components/QuestionPage';
import { StepSlider } from '../components/StepSlider';

export function WorkoutLengthQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const { answers } = useProfileAnswers();
  const form = useForm<WorkoutLengthStepFormValues>({
    resolver: zodResolver(workoutLengthStepFormSchema),
    defaultValues: { workoutMinutes: answers.workoutMinutes ?? FIRST_SHOWN_WORKOUT_MINUTES },
  });
  const { field } = useController({ control: form.control, name: 'workoutMinutes' });
  useQuestionForm({
    form,
    schema: workoutLengthStepFormSchema,
    toAnswers: ({ workoutMinutes }) => ({ workoutMinutes }),
    toLabel: ({ workoutMinutes }) => t('units:value.min', { value: workoutMinutes }),
  });

  return (
    <QuestionPage
      title={t('question.workoutLength.title')}
      description={t('question.workoutLength.description')}
    >
      <MinutesRing minutes={field.value} />
      <View className="pt-8">
        <StepSlider
          label={t('question.workoutLength.label')}
          valueText={t('question.workoutLength.minutes', { count: field.value })}
          scale={WORKOUT_SCALE}
          value={field.value}
          onChange={field.onChange}
        />
        <View className="flex-row justify-between">
          <Text variant="bodySm" className="text-foreground-secondary">
            {t('units:value.min', { value: WORKOUT_SCALE.min })}
          </Text>
          <Text variant="bodySm" className="text-foreground-secondary">
            {t('units:value.min', { value: WORKOUT_SCALE.max })}
          </Text>
        </View>
      </View>
    </QuestionPage>
  );
}
