import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { INTERESTS } from '@/features/profile';

import { INTEREST_TITLE_KEY } from '../answerTexts';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  interestsStepFormSchema,
  type InterestsStepFormValues,
} from '../schemas/profileSetup.schema';
import { toggle } from '../services/choices.service';
import { ChoiceList } from '../components/ChoiceList';
import { QuestionPage } from '../components/QuestionPage';

import type { ReactElement } from 'react';

export function InterestsQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const answers = useQuestionAnswers();
  const form = useForm<InterestsStepFormValues>({
    resolver: zodResolver(interestsStepFormSchema),
    defaultValues: { interests: answers.interests ?? [] },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'interests' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    field: 'interests',
    schema: interestsStepFormSchema,
    toAnswers: ({ interests }) => ({ interests }),
    toLabel: ({ interests }) => t('picked', { count: interests.length }),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.interests.title')}
      description={t('question.interests.description')}
      error={fieldState.error?.message}
    >
      <ChoiceList
        answers={INTERESTS}
        titleKeys={INTEREST_TITLE_KEY}
        value={field.value}
        onToggle={(interest) => field.onChange(toggle(field.value, interest))}
      />
    </QuestionPage>
  );
}
