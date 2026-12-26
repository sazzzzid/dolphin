import type { ReactElement } from 'react';

import { Stack, Unmatched, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';

import { useGymRecordName } from '@/features/gym';
import { PROFILE_PAGES, ProfileSetupScreen } from '@/features/onboarding';

const paramsSchema = z.object({ step: z.enum(PROFILE_PAGES) });

export default function ProfileSetupRoute(): ReactElement {
  const params = paramsSchema.safeParse(useLocalSearchParams());
  const gymRecordName = useGymRecordName();

  if (!params.success) return <Unmatched />;
  const { step } = params.data;

  return (
    <>
      {/* All of it is one page, so a swipe back would leave it all at once. */}
      <Stack.Screen options={{ gestureEnabled: step === PROFILE_PAGES[0] }} />
      <ProfileSetupScreen page={step} gymRecordName={gymRecordName} />
    </>
  );
}
