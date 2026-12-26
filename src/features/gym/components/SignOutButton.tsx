import type { ReactElement } from 'react';

import { Button } from '@/shared/components/ui';
import { useLogout, useSignedInEmail } from '@/features/auth';

/** A way out for someone who used the wrong account. */
export function SignOutButton(): ReactElement {
  const email = useSignedInEmail();
  const { mutate: logout, isPending } = useLogout();

  return (
    <Button
      title="Sign out"
      variant="ghost"
      accessibilityHint={`Signed in as ${email}`}
      isLoading={isPending}
      onPress={() => logout()}
      className="-me-2 px-2"
    />
  );
}
