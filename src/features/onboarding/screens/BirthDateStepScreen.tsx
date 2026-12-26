import { type ReactElement, useRef, useState } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useController, useForm } from 'react-hook-form';

import { FormError } from '@/shared/components/form/FormError';
import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { Button } from '@/shared/components/ui';

import { SetupHeader } from '../components/SetupHeader';
import { Wheel } from '../components/Wheel';
import { WheelBand } from '../components/WheelBand';
import { FIRST_SHOWN_BIRTH_DATE, MAX_AGE_YEARS, MONTH_NAMES } from '../constants';
import { useRevealError } from '../hooks/useRevealError';
import {
  birthDateStepFormSchema,
  type BirthDateStepFormInput,
  type BirthDateStepFormValues,
} from '../schemas/profileSetup.schema';
import { type BirthDate, countDaysInMonth, withExistingDay } from '../services/birthDate.service';

/** Always 31, so the wheel keeps its length. It turns back from a day the month doesn't have. */
const DAYS = Array.from({ length: 31 }, (_, index) => String(index + 1));

/** The third step of profile setup. */
export function BirthDateStepScreen(): ReactElement {
  const [firstYear] = useState(() => new Date().getFullYear() - MAX_AGE_YEARS);
  const form = useForm<BirthDateStepFormInput, unknown, BirthDateStepFormValues>({
    resolver: zodResolver(birthDateStepFormSchema),
    defaultValues: { birthDate: FIRST_SHOWN_BIRTH_DATE },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'birthDate' });
  const scrollView = useRevealError(field.ref);
  const { day, month, year } = field.value;
  const years = Array.from({ length: MAX_AGE_YEARS + 1 }, (_, index) => String(firstYear + index));

  // Kept out of the form, because redrawing for every item that passes makes the wheel stutter.
  const turningParts = useRef<Partial<BirthDate>>({});
  const change = (part: keyof BirthDate, value: number, isSettled: boolean) => {
    if (!isSettled) {
      turningParts.current[part] = value;
      return;
    }
    delete turningParts.current[part];
    field.onChange(withExistingDay({ ...form.getValues('birthDate'), [part]: value }));
  };

  // The backend can't store a profile yet, and the next step has no design. So this keeps nothing.
  const submit = () => {
    // Takes what is in the band right now, also when a wheel still turns.
    form.setValue('birthDate', { ...form.getValues('birthDate'), ...turningParts.current });
    void form.handleSubmit(() => router.navigate('/account'))();
  };

  return (
    <ScrollScreen ref={scrollView} action={<Button title="Continue" onPress={submit} />}>
      <SetupHeader step={3} onBack={() => router.dismissTo('/profile-setup/goal')} />
      <PageTitle
        title="When were you born?"
        description="We use your age to set the right effort level."
        className="mb-16 mt-4"
      />
      <View className="flex-row">
        <Wheel
          label="Day"
          items={DAYS}
          index={day - 1}
          lastIndex={countDaysInMonth({ month, year }) - 1}
          onChange={(index, isSettled) => change('day', index + 1, isSettled)}
          className="w-1/4"
          bandClassName="rounded-s-md"
        />
        <Wheel
          label="Month"
          items={MONTH_NAMES}
          index={month - 1}
          onChange={(index, isSettled) => change('month', index + 1, isSettled)}
          className="w-5/12"
        />
        <Wheel
          label="Year"
          items={years}
          index={year - firstYear}
          onChange={(index, isSettled) => change('year', firstYear + index, isSettled)}
          className="w-1/3"
          bandClassName="rounded-e-md"
        />
        <WheelBand />
      </View>
      <FormError message={fieldState.error?.message} className="pt-3" />
    </ScrollScreen>
  );
}
