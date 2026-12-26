import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import {
  type Interest,
  INTERESTS,
  interestsStepFormSchema,
  type InterestsStepFormValues,
} from '../schemas/profileSetup.schema';
import { toggle } from '../services/choices.service';
import { ChoiceList } from '../components/ChoiceList';
import { QuestionPage } from '../components/QuestionPage';

const INTEREST_TITLE: Record<Interest, string> = {
  strength: 'Strength',
  cardio: 'Cardio',
  yoga: 'Yoga',
  hiit: 'HIIT',
  crossfit: 'CrossFit',
  boxing: 'Boxing',
  zumba: 'Zumba',
  swimming: 'Swimming',
  running: 'Running',
  sports: 'Sports',
};

export function InterestsQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<InterestsStepFormValues>({
    resolver: zodResolver(interestsStepFormSchema),
    defaultValues: { interests: answers.interests ?? [] },
  });
  const { field } = useController({ control: form.control, name: 'interests' });
  useQuestionForm({
    form,
    schema: interestsStepFormSchema,
    toAnswers: ({ interests }) => ({ interests }),
    toLabel: ({ interests }) => (interests.length ? `${interests.length} picked` : 'None picked'),
  });

  return (
    <QuestionPage title="What do you enjoy?" description="Pick as many as you like.">
      <ChoiceList
        answers={INTERESTS}
        titles={INTEREST_TITLE}
        value={field.value}
        onToggle={(interest) => field.onChange(toggle(field.value, interest))}
      />
    </QuestionPage>
  );
}
