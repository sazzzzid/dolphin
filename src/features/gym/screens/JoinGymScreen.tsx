import type { ReactElement } from 'react';

import { router } from 'expo-router';

import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { Button } from '@/shared/components/ui';

import { JoinGymForm } from '../components/JoinGymForm';
import { SignedInAs } from '../components/SignedInAs';

export function JoinGymScreen(): ReactElement {
  return (
    <ScrollScreen footer={<SignedInAs />}>
      <PageTitle
        title="Join your gym"
        description="Ask your gym for these two codes. The gym owner then approves your request."
        className="mb-8 mt-5"
      />
      <JoinGymForm />
      <Button
        title="Skip for now"
        variant="link"
        onPress={() => router.navigate('/profile-setup/name')}
        className="mt-3 self-center"
      />
    </ScrollScreen>
  );
}
