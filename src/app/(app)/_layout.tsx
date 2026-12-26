import type { ReactElement } from 'react';

import { Stack } from 'expo-router';

import { MembershipCardProvider } from '@/features/gym';
import { ProfileAnswersProvider, useCardHolder } from '@/features/onboarding';
import { SLIDING_PAGES } from '@/shared/constants/navigation';
import { TypefaceContext } from '@/shared/theme';

function PagesWithCard(): ReactElement {
  return (
    <MembershipCardProvider holder={useCardHolder()}>
      <Stack screenOptions={SLIDING_PAGES} />
    </MembershipCardProvider>
  );
}

export default function AppLayout(): ReactElement {
  return (
    <TypefaceContext value="brand">
      <ProfileAnswersProvider>
        <PagesWithCard />
      </ProfileAnswersProvider>
    </TypefaceContext>
  );
}
