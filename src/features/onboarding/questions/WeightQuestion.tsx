import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FIRST_SHOWN_WEIGHT_KG, LINES_PER_KG, MAX_WEIGHT_KG, MIN_WEIGHT_KG } from '../constants';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  weightStepFormSchema,
  type WeightStepFormInput,
  type WeightStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  formatKilos,
  isAllowedWeight,
  toNearestHalf,
  toWeightLine,
} from '../services/weight.service';
import { QuestionPage } from '../components/QuestionPage';
import { WeightInput } from '../components/WeightInput';
import { WeightRuler } from '../components/WeightRuler';

export function WeightQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const answers = useQuestionAnswers();
  const [isTyping, setIsTyping] = useState(false);
  const form = useForm<WeightStepFormInput, unknown, WeightStepFormValues>({
    resolver: zodResolver(weightStepFormSchema),
    defaultValues: { weightKg: answers.weightKg ?? FIRST_SHOWN_WEIGHT_KG },
    // Not on every key, or the message would come and go while typing 7, 72.
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });
  const { field, fieldState } = useController({ control: form.control, name: 'weightKg' });
  const scrollView = useRevealError(field.ref);
  const weightKg = field.value;

  const change = (nextKg: number | null) => {
    field.onChange(nextKg);
    // It appears late, but goes as soon as the weight is fine.
    if (isAllowedWeight(nextKg)) form.clearErrors('weightKg');
  };

  useQuestionForm({
    form,
    field: 'weightKg',
    schema: weightStepFormSchema,
    toAnswers: (values) => ({ weightKg: toNearestHalf(values.weightKg) }),
    toLabel: (values) => formatKilos(toNearestHalf(values.weightKg), t),
    beforeSubmit: Keyboard.dismiss,
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.weight.title')}
      error={fieldState.error?.message}
      errorValues={{ min: MIN_WEIGHT_KG, max: MAX_WEIGHT_KG }}
    >
      <View className="max-h-20 min-h-4 flex-1" />
      <View className="items-center pb-8">
        <WeightInput
          label={t('question.weight.inputLabel')}
          size="hero"
          value={weightKg}
          onChange={change}
          onFocus={() => setIsTyping(true)}
          onBlur={() => {
            setIsTyping(false);
            if (weightKg !== null) field.onChange(toNearestHalf(weightKg));
            field.onBlur();
          }}
        />
      </View>
      <WeightRuler
        label={t('question.weight.label')}
        valueText={weightKg === null ? '' : formatKilos(weightKg, t)}
        line={toWeightLine(weightKg, isTyping)}
        isTyping={isTyping}
        onTouch={() => setIsTyping(false)}
        onChange={(line) => change(line / LINES_PER_KG)}
      />
    </QuestionPage>
  );
}
