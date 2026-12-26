import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Sprout, TrendingUp, Trophy } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { EXPERIENCE_TITLE_KEY } from '../answerTexts';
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
    titleKey: EXPERIENCE_TITLE_KEY.beginner,
    descriptionKey: 'question.experience.beginner',
    icon: Sprout,
    move: 'flex',
  },
  intermediate: {
    titleKey: EXPERIENCE_TITLE_KEY.intermediate,
    descriptionKey: 'question.experience.intermediate',
    icon: TrendingUp,
    move: 'lift',
  },
  advanced: {
    titleKey: EXPERIENCE_TITLE_KEY.advanced,
    descriptionKey: 'question.experience.advanced',
    icon: Trophy,
    move: 'swing',
  },
};

export function ExperienceQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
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
    toLabel: ({ experience }) => t(EXPERIENCE_TITLE_KEY[experience]),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.experience.title')}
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
