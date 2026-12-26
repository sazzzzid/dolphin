import type { ReactElement } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { HEALTH_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import {
  HEALTH_ANSWERS,
  healthStepFormSchema,
  type HealthStepFormValues,
} from '../schemas/profileSetup.schema';
import { toggleHealth } from '../services/choices.service';
import { ChoiceList } from '../components/ChoiceList';
import { Note } from '../components/Note';
import { QuestionPage } from '../components/QuestionPage';

/** These answers are sensitive. They must never reach a log, analytics or a notification. */
export function HealthQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<HealthStepFormValues>({
    resolver: zodResolver(healthStepFormSchema),
    defaultValues: { health: answers.health ?? [] },
  });
  const { field } = useController({ control: form.control, name: 'health' });
  useQuestionForm({
    form,
    schema: healthStepFormSchema,
    toAnswers: ({ health }) => ({ health }),
    // Never the answer itself: someone may be looking over the user's shoulder.
    toLabel: () => 'Saved',
  });

  return (
    <QuestionPage title="Any injuries or health conditions?" description="Pick all that apply.">
      <ChoiceList
        answers={HEALTH_ANSWERS}
        titles={HEALTH_TITLE}
        value={field.value}
        onToggle={(answer) => field.onChange(toggleHealth(field.value, answer))}
      />
      <View className="pt-5">
        <Note text="By tapping Continue, you agree that we can use this to adjust your workouts." />
      </View>
    </QuestionPage>
  );
}
