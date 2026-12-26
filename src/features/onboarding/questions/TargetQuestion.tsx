import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';

import {
  FIRST_SHOWN_PACE_KG,
  FIRST_SHOWN_WEIGHT_KG,
  LINES_PER_KG,
  MAX_WEIGHT_KG,
  MIN_WEIGHT_KG,
  PACE_SCALE,
} from '../constants';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  makeTargetStepFormSchema,
  type TargetStepFormInput,
  type TargetStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  formatKilos,
  getFirstTarget,
  hasPossibleTarget,
  isAllowedWeight,
  planWeight,
  toNearestHalf,
  toWeightLine,
} from '../services/weight.service';
import { NoTarget } from '../components/NoTarget';
import { Note } from '../components/Note';
import { QuestionPage } from '../components/QuestionPage';
import { StepSlider } from '../components/StepSlider';
import { WeightChart } from '../components/WeightChart';
import { WeightInput } from '../components/WeightInput';
import { WeightRuler } from '../components/WeightRuler';

function TargetForm(): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const answers = useQuestionAnswers();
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
    field: 'targetWeightKg',
    schema,
    toAnswers: ({ targetWeightKg, weeklyPaceKg }) => ({ targetWeightKg, weeklyPaceKg }),
    toLabel: ({ targetWeightKg }) => formatKilos(targetWeightKg, t),
    beforeSubmit: Keyboard.dismiss,
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.target.title')}
      error={fieldState.error?.message}
      errorValues={{ weight: weightKg, min: MIN_WEIGHT_KG, max: MAX_WEIGHT_KG }}
    >
      <View className="-mt-4">
        <WeightChart weightKg={weightKg} targetWeightKg={shownTarget} plan={plan} />
      </View>
      <View className="flex-row flex-wrap items-center justify-between pt-3">
        <Text className="font-semibold">{t('question.target.label')}</Text>
        <WeightInput
          label={t('question.target.inputLabel')}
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
        label={t('question.target.label')}
        valueText={target === null ? '' : formatKilos(target, t)}
        line={toWeightLine(target, isTyping)}
        isTyping={isTyping}
        onTouch={() => setIsTyping(false)}
        onChange={(line) => change(line / LINES_PER_KG)}
      />
      <View className="flex-row flex-wrap items-center justify-between pt-3">
        <Text className="font-semibold">{t('question.target.pace')}</Text>
        <View className="flex-row items-end gap-1.5">
          <Text variant="h1" accessibilityRole="none">
            {paceField.value}
          </Text>
          <Text variant="h3" accessibilityRole="none" className="pb-1 text-foreground-secondary">
            {t('units:symbol.kg')}
          </Text>
        </View>
      </View>
      <StepSlider
        label={t('question.target.pace')}
        valueText={t('question.target.paceValue', {
          weight: t('units:value.kg', { value: paceField.value }),
        })}
        scale={PACE_SCALE}
        value={paceField.value}
        onChange={paceField.onChange}
      />
      <View className="pt-2">
        {plan.changeKg === 0 ? (
          <Note title={t('question.target.noChange')} text={t('question.target.noChangeHint')} />
        ) : (
          <Note
            title={t(plan.changeKg < 0 ? 'question.target.toLose' : 'question.target.toGain', {
              weight: t('units:value.kg', { value: Math.abs(plan.changeKg) }),
            })}
            text={t('question.target.weeks', { count: plan.weeks })}
          />
        )}
      </View>
    </QuestionPage>
  );
}

export function TargetQuestion(): ReactElement {
  const { goal, weightKg } = useQuestionAnswers();

  if (goal && weightKg !== undefined && !hasPossibleTarget(goal, weightKg)) {
    return <NoTarget goal={goal} />;
  }
  return <TargetForm />;
}
