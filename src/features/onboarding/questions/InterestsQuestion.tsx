import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { INTEREST_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import {
  INTERESTS,
  interestsStepFormSchema,
  type InterestsStepFormValues,
} from '../schemas/profileSetup.schema';
import { toggle } from '../services/choices.service';
import { formatInterests } from '../services/details.service';
import { ChoiceList } from '../components/ChoiceList';
import { QuestionPage } from '../components/QuestionPage';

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
    toLabel: ({ interests }) => formatInterests(interests),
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
