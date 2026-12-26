import type { ReactElement } from 'react';

import { Stack, Unmatched, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';

import { useGymRecordName } from '@/features/gym';
import { PROFILE_STEPS, ProfileSetupScreen } from '@/features/onboarding';

const paramsSchema = z.object({ step: z.enum(PROFILE_STEPS) });

export default function ProfileSetupRoute(): ReactElement {
  const params = paramsSchema.safeParse(useLocalSearchParams());
  const gymRecordName = useGymRecordName();

  if (!params.success) return <Unmatched />;
  const { step } = params.data;

  return (
    <>
      {/* All questions are one page, so a swipe back would leave them all at once. */}
      <Stack.Screen options={{ gestureEnabled: step === PROFILE_STEPS[0] }} />
      <ProfileSetupScreen step={step} gymRecordName={gymRecordName} />
    </>
  );
}
