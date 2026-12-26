import type { ReactElement } from 'react';
import { Keyboard, View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { FormInput } from '@/shared/components/form/FormInput';
import { Button } from '@/shared/components/ui';

import { joinGymFormSchema, type JoinGymFormInput } from '../schemas/joinGym.schema';

export function JoinGymForm(): ReactElement {
  const form = useForm<JoinGymFormInput>({
    resolver: zodResolver(joinGymFormSchema),
    defaultValues: { gymCode: '', memberCode: '' },
    // Not when leaving a field, or an error would flash on the way out after "Skip for now".
    mode: 'onSubmit',
  });

  // Only checks the codes. The backend has no endpoint for join requests yet, so nothing is sent.
  const submit = () => void form.handleSubmit(() => Keyboard.dismiss())();

  return (
    <View className="gap-6">
      <View className="gap-4">
        <FormInput
          control={form.control}
          name="gymCode"
          label="Gym code"
          keyboardType="number-pad"
          autoComplete="off"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => form.setFocus('memberCode')}
        />
        <FormInput
          control={form.control}
          name="memberCode"
          label="MEM code"
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
      </View>
      <Button title="Send request" onPress={submit} />
    </View>
  );
}
