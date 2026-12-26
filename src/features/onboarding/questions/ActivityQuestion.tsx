import type { ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { Footprints, HardHat, Laptop } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';

import { ACTIVITY_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Activity,
  ACTIVITY_LEVELS,
  activityStepFormSchema,
  type ActivityStepFormInput,
  type ActivityStepFormValues,
} from '../schemas/profileSetup.schema';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

const ACTIVITY_OPTION: Record<Activity, Option> = {
  sitting: {
    title: ACTIVITY_TITLE.sitting,
    description: 'Desk job, studying or driving',
    icon: Laptop,
    move: 'beat',
  },
  onFeet: {
    title: ACTIVITY_TITLE.onFeet,
    description: 'Shop work, teaching or lots of walking',
    icon: Footprints,
    move: 'lift',
  },
  veryActive: {
    title: ACTIVITY_TITLE.veryActive,
    description: 'Building, farming or lifting at work',
    icon: HardHat,
    move: 'swing',
  },
};

export function ActivityQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const form = useForm<ActivityStepFormInput, unknown, ActivityStepFormValues>({
    resolver: zodResolver(activityStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { activity: answers.activity ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'activity' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    schema: activityStepFormSchema,
    toAnswers: ({ activity }) => ({ activity }),
    toLabel: ({ activity }) => ACTIVITY_TITLE[activity],
  });

  return (
    <QuestionPage
      ref={scrollView}
      title="How active is your day?"
      description="Not counting your workouts."
      error={fieldState.error?.message}
    >
      <OptionList
        answers={ACTIVITY_LEVELS}
        options={ACTIVITY_OPTION}
        value={field.value}
        onChange={field.onChange}
      />
    </QuestionPage>
  );
}
