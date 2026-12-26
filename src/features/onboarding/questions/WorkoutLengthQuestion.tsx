import type { ReactElement } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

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
    toLabel: ({ workoutMinutes }) => `${workoutMinutes} min`,
  });

  return (
    <QuestionPage title="How long is each workout?" description="Include your warm-up.">
      <MinutesRing minutes={field.value} />
      <View className="pt-8">
        <StepSlider
          label="Workout length"
          valueText={`${field.value} minutes`}
          scale={WORKOUT_SCALE}
          value={field.value}
          onChange={field.onChange}
        />
        <View className="flex-row justify-between">
          <Text variant="bodySm" className="text-foreground-secondary">
            {WORKOUT_SCALE.min} min
          </Text>
          <Text variant="bodySm" className="text-foreground-secondary">
            {WORKOUT_SCALE.max} min
          </Text>
        </View>
      </View>
    </QuestionPage>
  );
}
