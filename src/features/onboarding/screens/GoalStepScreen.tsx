import type { ReactElement } from 'react';
import { View } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import {
  BicepsFlexed,
  Dumbbell,
  Flame,
  HeartPulse,
  type LucideIcon,
  Smile,
} from 'lucide-react-native';
import { useController, useForm } from 'react-hook-form';

import { FormError } from '@/shared/components/form/FormError';
import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { Button } from '@/shared/components/ui';

import { OptionCard } from '../components/OptionCard';
import { SetupHeader } from '../components/SetupHeader';
import { useRevealError } from '../hooks/useRevealError';
import {
  type Goal,
  goalStepFormSchema,
  type GoalStepFormInput,
  type GoalStepFormValues,
  GOALS,
} from '../schemas/profileSetup.schema';

const GOAL_OPTION: Record<Goal, { icon: LucideIcon; title: string }> = {
  loseFat: { icon: Flame, title: 'Lose fat' },
  buildMuscle: { icon: Dumbbell, title: 'Build muscle' },
  getStronger: { icon: BicepsFlexed, title: 'Get stronger' },
  improveStamina: { icon: HeartPulse, title: 'Improve stamina' },
  stayFit: { icon: Smile, title: 'Stay fit' },
};

/** The second step of profile setup. */
export function GoalStepScreen(): ReactElement {
  const form = useForm<GoalStepFormInput, unknown, GoalStepFormValues>({
    resolver: zodResolver(goalStepFormSchema),
    defaultValues: { goal: null },
  });
  const { field, fieldState } = useController({ control: form.control, name: 'goal' });
  const scrollView = useRevealError(field.ref);

  // Only checks the goal. The backend can't store a profile yet.
  const submit = () => void form.handleSubmit(() => router.navigate('/profile-setup/birth-date'))();

  return (
    <ScrollScreen ref={scrollView} action={<Button title="Continue" onPress={submit} />}>
      <SetupHeader step={2} onBack={() => router.dismissTo('/profile-setup/name')} />
      <PageTitle
        title="What’s your main goal?"
        description="Pick one. You can change it later."
        className="mb-6 mt-4"
      />
      <View accessibilityRole="radiogroup" className="gap-3">
        {GOALS.map((goal) => (
          <OptionCard
            key={goal}
            {...GOAL_OPTION[goal]}
            isSelected={field.value === goal}
            onPress={() => field.onChange(goal)}
          />
        ))}
      </View>
      <FormError message={fieldState.error?.message} className="pt-3" />
    </ScrollScreen>
  );
}
