import type { ReactElement } from 'react';
import { Keyboard } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { FormInput } from '@/shared/components/form/FormInput';
import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { Button } from '@/shared/components/ui';

import { SetupHeader } from '../components/SetupHeader';
import { nameStepFormSchema, type NameStepFormInput } from '../schemas/profileSetup.schema';

type NameStepScreenProps = {
  /** The name in the gym's record. Left out when there is no record, such as after skipping. */
  gymRecordName?: string;
};

/** The first step of profile setup. */
export function NameStepScreen({ gymRecordName }: NameStepScreenProps): ReactElement {
  const form = useForm<NameStepFormInput>({
    resolver: zodResolver(nameStepFormSchema),
    defaultValues: { name: gymRecordName ?? '' },
    mode: 'onSubmit',
  });

  // Only checks the name. The backend can't store a profile yet.
  const submit = () =>
    void form.handleSubmit(() => {
      Keyboard.dismiss();
      router.navigate('/profile-setup/goal');
    })();

  return (
    <ScrollScreen action={<Button title="Continue" onPress={submit} />}>
      <SetupHeader step={1} />
      <PageTitle
        title="What’s your name?"
        description={
          gymRecordName ? 'Filled in from your gym’s record. Change it if it’s wrong.' : undefined
        }
        className="mb-8 mt-4"
      />
      <FormInput
        control={form.control}
        name="name"
        label="Name"
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="name"
        textContentType="name"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
    </ScrollScreen>
  );
}
