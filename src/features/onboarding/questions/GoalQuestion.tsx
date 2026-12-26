import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { BicepsFlexed, Dumbbell, Flame, HeartPulse, Smile } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';

import { GOAL_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Goal,
  GOALS,
  goalStepFormSchema,
  type GoalStepFormInput,
  type GoalStepFormValues,
} from '../schemas/profileSetup.schema';
import { getFirstName } from '../services/steps.service';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

const QUESTION = 'What’s your main goal?';
const GOAL_OPTION: Record<Goal, Option> = {
  loseFat: { title: GOAL_TITLE.loseFat, icon: Flame, move: 'flicker' },
  buildMuscle: { title: GOAL_TITLE.buildMuscle, icon: Dumbbell, move: 'lift' },
  getStronger: { title: GOAL_TITLE.getStronger, icon: BicepsFlexed, move: 'flex' },
  improveStamina: { title: GOAL_TITLE.improveStamina, icon: HeartPulse, move: 'beat' },
  stayFit: { title: GOAL_TITLE.stayFit, icon: Smile, move: 'swing' },
};

export function GoalQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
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
    schema: goalStepFormSchema,
    toAnswers: ({ goal }) => ({ goal }),
    toLabel: ({ goal }) => GOAL_TITLE[goal],
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={firstName ? `Nice to meet you, ${firstName}. ${QUESTION}` : QUESTION}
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
