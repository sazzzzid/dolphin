import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { FIRST_SHOWN_WEIGHT_KG, LINES_PER_KG } from '../constants';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  weightStepFormSchema,
  type WeightStepFormInput,
  type WeightStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  formatWeight,
  isAllowedWeight,
  toNearestHalf,
  toWeightLine,
} from '../services/weight.service';
import { QuestionPage } from '../components/QuestionPage';
import { WeightInput } from '../components/WeightInput';
import { WeightRuler } from '../components/WeightRuler';

export function WeightQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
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
    schema: weightStepFormSchema,
    toAnswers: (values) => ({ weightKg: toNearestHalf(values.weightKg) }),
    toLabel: (values) => `${formatWeight(toNearestHalf(values.weightKg))} kg`,
    beforeSubmit: Keyboard.dismiss,
  });

  return (
    <QuestionPage ref={scrollView} title="What do you weigh now?" error={fieldState.error?.message}>
      <View className="max-h-20 min-h-4 flex-1" />
      <View className="items-center pb-8">
        <WeightInput
          label="Weight in kilograms"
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
        label="Weight"
        valueText={weightKg === null ? '' : `${formatWeight(weightKg)} kg`}
        line={toWeightLine(weightKg, isTyping)}
        isTyping={isTyping}
        onTouch={() => setIsTyping(false)}
        onChange={(line) => change(line / LINES_PER_KG)}
      />
    </QuestionPage>
  );
}
