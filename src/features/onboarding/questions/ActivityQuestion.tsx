import { zodResolver } from '@hookform/resolvers/zod';
import { Footprints, HardHat, Laptop } from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { type Activity, ACTIVITY_LEVELS } from '@/features/profile';

import { ACTIVITY_TITLE_KEY } from '../answerTexts';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  activityStepFormSchema,
  type ActivityStepFormInput,
  type ActivityStepFormValues,
} from '../schemas/profileSetup.schema';
import { type Option, OptionList } from '../components/OptionList';
import { QuestionPage } from '../components/QuestionPage';

import type { ReactElement } from 'react';

const ACTIVITY_OPTION: Record<Activity, Option> = {
  sitting: {
    titleKey: ACTIVITY_TITLE_KEY.sitting,
    descriptionKey: 'question.activity.sitting',
    icon: Laptop,
    move: 'beat',
  },
  onFeet: {
    titleKey: ACTIVITY_TITLE_KEY.onFeet,
    descriptionKey: 'question.activity.onFeet',
    icon: Footprints,
    move: 'lift',
  },
  veryActive: {
    titleKey: ACTIVITY_TITLE_KEY.veryActive,
    descriptionKey: 'question.activity.veryActive',
    icon: HardHat,
    move: 'swing',
  },
};

export function ActivityQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const answers = useQuestionAnswers();
  const form = useForm<ActivityStepFormInput, unknown, ActivityStepFormValues>({
    resolver: zodResolver(activityStepFormSchema),
    // Nothing is picked at first, and then "Continue" explains what is missing.
    defaultValues: { activity: answers.activity ?? null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'activity' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    field: 'activity',
    schema: activityStepFormSchema,
    toAnswers: ({ activity }) => ({ activity }),
    toLabel: ({ activity }) => t(ACTIVITY_TITLE_KEY[activity]),
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.activity.title')}
      description={t('question.activity.description')}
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
