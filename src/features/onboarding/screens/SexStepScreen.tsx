import type { ReactElement } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useController, useForm } from 'react-hook-form';

import { FormError } from '@/shared/components/form/FormError';
import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { Button } from '@/shared/components/ui';

import { OptionCard } from '../components/OptionCard';
import { SetupHeader } from '../components/SetupHeader';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Sex,
  SEX_ANSWERS,
  sexStepFormSchema,
  type SexStepFormInput,
  type SexStepFormValues,
} from '../schemas/profileSetup.schema';

const SEX_TITLE: Record<Sex, string> = {
  female: 'Female',
  male: 'Male',
  preferNotToSay: 'Prefer not to say',
};

/** The fourth step of profile setup. */
export function SexStepScreen(): ReactElement {
  const form = useForm<SexStepFormInput, unknown, SexStepFormValues>({
    resolver: zodResolver(sexStepFormSchema),
    defaultValues: { sex: null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'sex' });
  const scrollView = useRevealError(field.ref);

  // Only checks the answer. The backend can't store a profile yet.
  const submit = () => void form.handleSubmit(() => router.navigate('/profile-setup/height'))();

  return (
    <ScrollScreen ref={scrollView} action={<Button title="Continue" onPress={submit} />}>
      <SetupHeader step={4} onBack={() => router.dismissTo('/profile-setup/birth-date')} />
      <PageTitle
        title="What’s your sex?"
        description="It makes your calorie estimate more accurate."
        className="mb-6 mt-4"
      />
      <View accessibilityRole="radiogroup" className="gap-3">
        {SEX_ANSWERS.map((sex) => (
          <OptionCard
            key={sex}
            title={SEX_TITLE[sex]}
            isSelected={field.value === sex}
            onPress={() => field.onChange(sex)}
          />
        ))}
      </View>
      <FormError message={fieldState.error?.message} className="pt-3" />
    </ScrollScreen>
  );
}
