import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Sex,
  SEX_ANSWERS,
  sexStepFormSchema,
  type SexStepFormInput,
  type SexStepFormValues,
} from '../schemas/profileSetup.schema';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

const SEX_OPTION: Record<Sex, Option> = {
  female: { title: 'Female' },
  male: { title: 'Male' },
  preferNotToSay: { title: 'Prefer not to say' },
};

export function SexQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<SexStepFormInput, unknown, SexStepFormValues>({
    resolver: zodResolver(sexStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { sex: answers.sex ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'sex' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    schema: sexStepFormSchema,
    toAnswers: ({ sex }) => ({ sex }),
    toLabel: ({ sex }) => SEX_OPTION[sex].title,
  });

  return (
    <QuestionPage
      ref={scrollView}
      title="What’s your sex?"
      description="It makes your calorie estimate more accurate."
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
