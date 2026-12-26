import { zodResolver } from '@hookform/resolvers/zod';
import { BicepsFlexed, Dumbbell, Flame, HeartPulse, Smile } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { type Goal, GOALS } from '@/features/profile';

import { GOAL_TITLE_KEY } from '../answerTexts';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  goalStepFormSchema,
  type GoalStepFormInput,
  type GoalStepFormValues,
} from '../schemas/profileSetup.schema';
import { getFirstName } from '../services/name.service';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

import type { ReactElement } from 'react';

const GOAL_OPTION: Record<Goal, Option> = {
  loseFat: { titleKey: GOAL_TITLE_KEY.loseFat, icon: Flame, move: 'flicker' },
  buildMuscle: { titleKey: GOAL_TITLE_KEY.buildMuscle, icon: Dumbbell, move: 'lift' },
  getStronger: { titleKey: GOAL_TITLE_KEY.getStronger, icon: BicepsFlexed, move: 'flex' },
  improveStamina: { titleKey: GOAL_TITLE_KEY.improveStamina, icon: HeartPulse, move: 'beat' },
  stayFit: { titleKey: GOAL_TITLE_KEY.stayFit, icon: Smile, move: 'swing' },
};

export function GoalQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const answers = useQuestionAnswers();
  const firstName = getFirstName(answers.name);
  const form = useForm<GoalStepFormInput, unknown, GoalStepFormValues>({
    resolver: zodResolver(goalStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { goal: answers.goal ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'goal' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    field: 'goal',
    schema: goalStepFormSchema,
    toAnswers: ({ goal }) => ({ goal }),
    toLabel: ({ goal }) => t(GOAL_TITLE_KEY[goal]),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={
        firstName ? t('question.goal.titleWithName', { name: firstName }) : t('question.goal.title')
      }
      error={fieldState.error?.message}
    >
      <OptionList
        answers={GOALS}
        options={GOAL_OPTION}
        value={field.value}
        onChange={field.onChange}
      />
    </QuestionPage>
  );
}
