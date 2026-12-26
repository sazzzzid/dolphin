import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/ui';
import { useLogout, useSignedInEmail } from '@/features/auth';

/** A way out for someone who used the wrong account. */
export function SignOutButton(): ReactElement {
  const { t } = useTranslation(['gym', 'common']);
  const email = useSignedInEmail();
  const { mutate: logout, isPending } = useLogout();

  return (
    <Button
      title={t('common:signOut')}
      variant="ghost"
      accessibilityHint={t('signOutHint', { email })}
      isLoading={isPending}
      onPress={() => logout()}
      className="-me-2 px-2"
    />
  );
}
