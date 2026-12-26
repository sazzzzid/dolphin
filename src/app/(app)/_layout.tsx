import { Stack } from 'expo-router';

import { SLIDING_PAGES } from '@/shared/constants/navigation';
import { TypefaceContext } from '@/shared/theme';
import { MembershipCardProvider } from '@/features/gym';
import { useAskRefusedAgain, useCardHolder } from '@/features/onboarding';
import { KeepProfile } from '@/features/profile';

import type { ReactElement } from 'react';

function PagesWithCard(): ReactElement {
  useAskRefusedAgain();

  return (
    <MembershipCardProvider holder={useCardHolder()}>
      <Stack screenOptions={SLIDING_PAGES} />
    </MembershipCardProvider>
  );
}

export default function AppLayout(): ReactElement {
  return (
    <TypefaceContext value="brand">
      <KeepProfile>
        <PagesWithCard />
      </KeepProfile>
    </TypefaceContext>
  );
}
