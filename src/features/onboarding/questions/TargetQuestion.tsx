import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';

import { Text } from '@/shared/components/ui';

import { FIRST_SHOWN_PACE_KG, FIRST_SHOWN_WEIGHT_KG, LINES_PER_KG, PACE_SCALE } from '../constants';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  makeTargetStepFormSchema,
  type TargetStepFormInput,
  type TargetStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  formatWeight,
  getFirstTarget,
  isAllowedWeight,
  planWeight,
  toNearestHalf,
  toWeightLine,
} from '../services/weight.service';
import { Note } from '../components/Note';
import { QuestionPage } from '../components/QuestionPage';
import { StepSlider } from '../components/StepSlider';
import { WeightChart } from '../components/WeightChart';
import { WeightInput } from '../components/WeightInput';
import { WeightRuler } from '../components/WeightRuler';

export function TargetQuestion(): ReactElement {
  const { answers } = useProfileAnswers();
  const { goal = 'loseFat', weightKg = FIRST_SHOWN_WEIGHT_KG } = answers;
  const [now] = useState(() => new Date());
  const [isTyping, setIsTyping] = useState(false);
  const [schema] = useState(() => makeTargetStepFormSchema({ goal, weightKg }));
  const [defaultValues] = useState(() => {
    const weeklyPaceKg = answers.weeklyPaceKg ?? FIRST_SHOWN_PACE_KG;
    const saved = { targetWeightKg: answers.targetWeightKg ?? null, weeklyPaceKg };
    // An old target no longer fits after a change of the goal or the weight.
    return schema.safeParse(saved).success
      ? saved
      : { targetWeightKg: getFirstTarget(goal, weightKg), weeklyPaceKg };
  });
  const form = useForm<TargetStepFormInput, unknown, TargetStepFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });
  const { field, fieldState } = useController({ control: form.control, name: 'targetWeightKg' });
  const { field: paceField } = useController({ control: form.control, name: 'weeklyPaceKg' });
  const scrollView = useRevealError(field.ref);
  const target = field.value;
  /** What the drawing shows while the number is empty or half typed. */
  const [shownTarget, setShownTarget] = useState(target ?? weightKg);
  if (isAllowedWeight(target) && target !== shownTarget) setShownTarget(target);

  const plan = planWeight(
    { weightKg, targetWeightKg: shownTarget, weeklyPaceKg: paceField.value },
    now,
  );
  const change = (nextKg: number | null) => {
    field.onChange(nextKg);
    if (schema.shape.targetWeightKg.safeParse(nextKg).success) form.clearErrors('targetWeightKg');
  };

  useQuestionForm({
    form,
    schema,
    toAnswers: ({ targetWeightKg, weeklyPaceKg }) => ({
      targetWeightKg: toNearestHalf(targetWeightKg),
      weeklyPaceKg,
    }),
    toLabel: ({ targetWeightKg }) => `${formatWeight(toNearestHalf(targetWeightKg))} kg`,
    beforeSubmit: Keyboard.dismiss,
  });

  return (
    <QuestionPage ref={scrollView} title="Set your target" error={fieldState.error?.message}>
      <View className="-mt-4">
        <WeightChart weightKg={weightKg} targetWeightKg={shownTarget} plan={plan} />
      </View>
      <View className="flex-row flex-wrap items-center justify-between pt-3">
        <Text className="font-semibold">Target weight</Text>
        <WeightInput
          label="Target weight in kilograms"
          size="row"
          value={target}
          onChange={change}
          onFocus={() => setIsTyping(true)}
          onBlur={() => {
            setIsTyping(false);
            if (target !== null) field.onChange(toNearestHalf(target));
            field.onBlur();
          }}
        />
      </View>
      <WeightRuler
        label="Target weight"
        valueText={target === null ? '' : `${formatWeight(target)} kg`}
        line={toWeightLine(target, isTyping)}
        isTyping={isTyping}
        onTouch={() => setIsTyping(false)}
        onChange={(line) => change(line / LINES_PER_KG)}
      />
      <View className="flex-row flex-wrap items-center justify-between pt-3">
        <Text className="font-semibold">Weekly pace</Text>
        <View className="flex-row items-end gap-1.5">
          <Text variant="h1" accessibilityRole="none">
            {paceField.value}
          </Text>
          <Text variant="h3" accessibilityRole="none" className="pb-1 text-foreground-secondary">
            kg
          </Text>
        </View>
      </View>
      <StepSlider
        label="Weekly pace"
        valueText={`${paceField.value} kg a week`}
        scale={PACE_SCALE}
        value={paceField.value}
        onChange={paceField.onChange}
      />
      <View className="pt-2">
        {plan.changeKg === 0 ? (
          <Note title="No change" text="Move the ruler to set your target." />
        ) : (
          <Note
            title={`${Math.abs(plan.changeKg)} kg to ${plan.changeKg < 0 ? 'lose' : 'gain'}`}
            text={`About ${plan.weeks} ${plan.weeks === 1 ? 'week' : 'weeks'} at this pace.`}
          />
        )}
      </View>
    </QuestionPage>
  );
}
