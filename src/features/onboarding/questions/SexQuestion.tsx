import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { type Sex, SEX_ANSWERS } from '@/features/profile';

import { SEX_TITLE_KEY } from '../answerTexts';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  sexStepFormSchema,
  type SexStepFormInput,
  type SexStepFormValues,
} from '../schemas/profileSetup.schema';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

import type { ReactElement } from 'react';

const SEX_OPTION: Record<Sex, Option> = {
  female: { titleKey: SEX_TITLE_KEY.female },
  male: { titleKey: SEX_TITLE_KEY.male },
  preferNotToSay: { titleKey: SEX_TITLE_KEY.preferNotToSay },
};

export function SexQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const answers = useQuestionAnswers();
  const form = useForm<SexStepFormInput, unknown, SexStepFormValues>({
    resolver: zodResolver(sexStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { sex: answers.sex ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'sex' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    field: 'sex',
    schema: sexStepFormSchema,
    toAnswers: ({ sex }) => ({ sex }),
    toLabel: ({ sex }) => t(SEX_TITLE_KEY[sex]),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.sex.title')}
      description={t('question.sex.description')}
      error={fieldState.error?.message}
    >
      <OptionList
        answers={SEX_ANSWERS}
        options={SEX_OPTION}
        value={field.value}
        onChange={field.onChange}
      />
    </QuestionPage>
  );
}
