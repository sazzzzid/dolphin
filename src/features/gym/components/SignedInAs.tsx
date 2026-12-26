import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Button, Text } from '@/shared/components/ui';
import { useLogout, useSignedInEmail } from '@/features/auth';

/** Shows which account is open, with a way out for someone who used the wrong one. */
export function SignedInAs(): ReactElement {
  const email = useSignedInEmail();
  const { mutate: logout, isPending } = useLogout();

  return (
    <View className="flex-row flex-wrap items-center justify-center">
      <Text variant="bodySm" className="text-foreground-secondary">
        Signed in as {email}
      </Text>
      <Button
        title="Sign out"
        variant="ghost"
        isLoading={isPending}
        onPress={() => logout()}
        className="px-1"
      />
    </View>
  );
}
