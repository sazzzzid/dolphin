import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { HEALTH_ANSWERS } from '@/features/profile';

import { HEALTH_TITLE_KEY } from '../answerTexts';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import { healthStepFormSchema, type HealthStepFormValues } from '../schemas/profileSetup.schema';
import { toggleHealth } from '../services/choices.service';
import { ChoiceList } from '../components/ChoiceList';
import { Note } from '../components/Note';
import { QuestionPage } from '../components/QuestionPage';

import type { ReactElement } from 'react';

/** These answers are sensitive. They must never reach a log, analytics or a notification. */
export function HealthQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const answers = useQuestionAnswers();
  const form = useForm<HealthStepFormValues>({
    resolver: zodResolver(healthStepFormSchema),
    defaultValues: { health: answers.health ?? [] },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'health' });
  const scrollView = useRevealError(field.ref);
  useQuestionForm({
    form,
    field: 'health',
    schema: healthStepFormSchema,
    toAnswers: ({ health }) => ({ health }),
    // Never the answer itself: someone may be looking over the user's shoulder.
    toLabel: () => t('saved'),
    savesOnBack: false,
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.health.title')}
      description={t('question.health.description')}
      error={fieldState.error?.message}
    >
      <ChoiceList
        answers={HEALTH_ANSWERS}
        titleKeys={HEALTH_TITLE_KEY}
        value={field.value}
        onToggle={(answer) => field.onChange(toggleHealth(field.value, answer))}
      />
      <View className="pt-5">
        <Note text={t('question.health.consent')} />
      </View>
    </QuestionPage>
  );
}
