import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { StepTransition } from '@/shared/components/layout/StepTransition';
import { fromWholeHeight, type HeightUnit } from '@/shared/utils';

import { HeightInput } from '../components/HeightInput';
import { HeightFigure } from '../components/HeightFigure';
import { QuestionPage } from '../components/QuestionPage';
import { Ruler } from '../components/Ruler';
import { UnitSwitch } from '../components/UnitSwitch';
import { FIRST_SHOWN_HEIGHT_CM, HEIGHT_SCALE } from '../constants';
import { useQuestionAnswers } from '../hooks/useQuestionAnswers';
import { useQuestionForm } from '../hooks/useQuestionForm';
import { useRevealError } from '../hooks/useRevealError';
import {
  heightStepFormSchema,
  type HeightStepFormInput,
  type HeightStepFormValues,
} from '../schemas/profileSetup.schema';
import {
  formatHeight,
  isAllowedHeight,
  toRulerValue,
  toShownHeight,
} from '../services/height.service';

const UNITS = ['cm', 'ft'] as const;

export function HeightQuestion(): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const answers = useQuestionAnswers();
  // Only changes how the height is shown. The height itself stays in centimetres.
  const [unit, setUnit] = useState<HeightUnit>('cm');
  const [isTyping, setIsTyping] = useState(false);
  const form = useForm<HeightStepFormInput, unknown, HeightStepFormValues>({
    resolver: zodResolver(heightStepFormSchema),
    defaultValues: { heightCm: answers.heightCm ?? FIRST_SHOWN_HEIGHT_CM },
    // Not on every key, or the message would come and go while typing 1, 18, 180.
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });
  const { field, fieldState } = useController({ control: form.control, name: 'heightCm' });
  const scrollView = useRevealError(field.ref);

  const amount = toShownHeight(field.value, unit);
  const rulerValue = toRulerValue(amount, unit, isTyping);

  const change = (nextAmount: number | null) => {
    const heightCm = nextAmount === null ? null : fromWholeHeight(nextAmount, unit);
    field.onChange(heightCm);
    // It appears late, but goes as soon as the height is fine.
    if (isAllowedHeight(heightCm)) form.clearErrors('heightCm');
  };

  const finishTyping = () => {
    setIsTyping(false);
    field.onBlur();
  };

  useQuestionForm({
    form,
    field: 'heightCm',
    schema: heightStepFormSchema,
    toAnswers: ({ heightCm }) => ({ heightCm }),
    toLabel: ({ heightCm }) => formatHeight(toShownHeight(heightCm, unit) ?? 0, unit, t),
    beforeSubmit: Keyboard.dismiss,
  });

  return (
    <QuestionPage
      ref={scrollView}
      title={t('question.height.title')}
      error={fieldState.error?.message}
    >
      <View className="self-start">
        <UnitSwitch units={UNITS} value={unit} onChange={setUnit} />
      </View>
      <View className="max-h-112 mt-2 min-h-64 flex-1">
        <StepTransition step={unit}>
          <View className="flex-1 flex-row justify-between">
            <View className="shrink">
              <HeightInput
                amount={amount}
                unit={unit}
                onChange={change}
                onFocus={() => setIsTyping(true)}
                onBlur={finishTyping}
              />
              <HeightFigure
                heightCm={rulerValue === null ? null : fromWholeHeight(rulerValue, unit)}
              />
            </View>
            <Ruler
              label={t('question.height.label')}
              valueText={amount === null ? '' : formatHeight(amount, unit, t)}
              scale={HEIGHT_SCALE[unit]}
              value={rulerValue}
              isTyping={isTyping}
              onTouch={() => setIsTyping(false)}
              onChange={change}
              className="-me-4"
            />
          </View>
        </StepTransition>
      </View>
    </QuestionPage>
  );
}
