import { type ReactElement, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useController, useForm } from 'react-hook-form';

import { FormError } from '@/shared/components/form/FormError';
import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { StepTransition } from '@/shared/components/layout/StepTransition';
import { Button, Text } from '@/shared/components/ui';
import { formatHeight, fromWholeHeight, type HeightUnit } from '@/shared/utils';

import { HeightInput } from '../components/HeightInput';
import { Ruler } from '../components/Ruler';
import { SetupHeader } from '../components/SetupHeader';
import { UnitSwitch } from '../components/UnitSwitch';
import { FIRST_SHOWN_HEIGHT_CM, HEIGHT_SCALE } from '../constants';
import { useRevealError } from '../hooks/useRevealError';
import {
  heightStepFormSchema,
  type HeightStepFormInput,
  type HeightStepFormValues,
} from '../schemas/profileSetup.schema';
import { isAllowedHeight, toRulerValue, toShownHeight } from '../services/height.service';

const UNITS = ['cm', 'ft'] as const;
const UNIT_NAMES = { cm: 'Centimetres', ft: 'Feet and inches' } as const;

/** The fifth step of profile setup. */
export function HeightStepScreen(): ReactElement {
  // Only changes how the height is shown. The height itself stays in centimetres.
  const [unit, setUnit] = useState<HeightUnit>('cm');
  const [isTyping, setIsTyping] = useState(false);
  const form = useForm<HeightStepFormInput, unknown, HeightStepFormValues>({
    resolver: zodResolver(heightStepFormSchema),
    defaultValues: { heightCm: FIRST_SHOWN_HEIGHT_CM },
    // Not on every key, or the message would come and go while typing 1, 18, 180.
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });
  const { field, fieldState } = useController({ control: form.control, name: 'heightCm' });
  const scrollView = useRevealError(field.ref);

  const amount = toShownHeight(field.value, unit);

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

  // The backend can't store a profile yet, and the next step isn't built. So this keeps nothing.
  const submit = () => {
    Keyboard.dismiss();
    void form.handleSubmit(() => router.navigate('/account'))();
  };

  return (
    <ScrollScreen ref={scrollView} action={<Button title="Continue" onPress={submit} />}>
      <SetupHeader step={5} onBack={() => router.dismissTo('/profile-setup/sex')} />
      <PageTitle title="How tall are you?" className="mb-6 mt-4" />
      <UnitSwitch units={UNITS} names={UNIT_NAMES} value={unit} onChange={setUnit} />
      <View className="mt-7 max-h-96 min-h-40 flex-1">
        <StepTransition step={unit}>
          <View className="flex-1 flex-row justify-between">
            <View className="shrink items-center justify-center">
              <HeightInput
                amount={amount}
                unit={unit}
                onChange={change}
                onFocus={() => setIsTyping(true)}
                onBlur={finishTyping}
              />
              <Text variant="bodySm" className="text-center text-foreground-secondary">
                Tap the number to type it
              </Text>
            </View>
            <Ruler
              label="Height"
              valueText={amount === null ? '' : formatHeight(amount, unit)}
              scale={HEIGHT_SCALE[unit]}
              value={toRulerValue(amount, unit, isTyping)}
              isTyping={isTyping}
              onTouch={() => setIsTyping(false)}
              onChange={change}
              className="-me-4"
            />
          </View>
        </StepTransition>
      </View>
      <FormError message={fieldState.error?.message} className="pt-3" />
    </ScrollScreen>
  );
}
