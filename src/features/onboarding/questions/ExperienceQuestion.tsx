import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Sprout, TrendingUp, Trophy } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';

import { EXPERIENCE_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Experience,
  EXPERIENCE_LEVELS,
  experienceStepFormSchema,
  type ExperienceStepFormInput,
  type ExperienceStepFormValues,
} from '../schemas/profileSetup.schema';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

const EXPERIENCE_OPTION: Record<Experience, Option> = {
  beginner: {
    title: EXPERIENCE_TITLE.beginner,
    description: 'New to the gym, or less than 6 months',
    icon: Sprout,
    move: 'flex',
  },
  intermediate: {
    title: EXPERIENCE_TITLE.intermediate,
    description: 'Training regularly for 6 months to 2 years',
    icon: TrendingUp,
    move: 'lift',
  },
  advanced: {
    title: EXPERIENCE_TITLE.advanced,
    description: 'Training regularly for over 2 years',
    icon: Trophy,
    move: 'swing',
  },
};

export function ExperienceQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<ExperienceStepFormInput, unknown, ExperienceStepFormValues>({
    resolver: zodResolver(experienceStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { experience: answers.experience ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'experience' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    schema: experienceStepFormSchema,
    toAnswers: ({ experience }) => ({ experience }),
    toLabel: ({ experience }) => EXPERIENCE_TITLE[experience],
  });

  return (
    <QuestionPage
      ref={scrollView}
      title="How much have you trained?"
      error={fieldState.error?.message}
    >
      <OptionList
        answers={EXPERIENCE_LEVELS}
        options={EXPERIENCE_OPTION}
        value={field.value}
        onChange={field.onChange}
      />
    </QuestionPage>
  );
}
