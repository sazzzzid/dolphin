import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { INTEREST_TITLE_KEY } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import {
  INTERESTS,
  interestsStepFormSchema,
  type InterestsStepFormValues,
} from '../schemas/profileSetup.schema';
import { toggle } from '../services/choices.service';
import { ChoiceList } from '../components/ChoiceList';
import { QuestionPage } from '../components/QuestionPage';

export function InterestsQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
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
    toLabel: ({ interests }) => t('picked', { count: interests.length }),
  });

  return (
    <QuestionPage
      title={t('question.interests.title')}
      description={t('question.interests.description')}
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
