import type { ReactElement } from 'react';

import { Ban, UserX } from 'lucide-react-native';

import { env } from '@/core/config';
import { Banner } from '@/shared/components/feedback/Banner';
import { Button } from '@/shared/components/ui';

import { AUTH_ERRORS } from '../constants';
import { useHardwareBack } from '../hooks/useHardwareBack';
import { useOpenEmailApp } from '../hooks/useOpenEmailApp';
import { leaveAuthStep } from '../navigation';
import type { ClosedAccountKind } from '../services/authErrors.service';
import { AuthStatus } from './AuthStatus';
import { BackToSignIn } from './BackToSignIn';

const CLOSED_ACCOUNT = {
  suspended: {
    icon: Ban,
    tone: 'destructive',
    title: 'Your account is suspended',
    description:
      'You can’t sign in while it’s suspended. Contact support if you think this is a mistake.',
  },
  deleted: {
    icon: UserX,
    tone: 'muted',
    title: 'This account was deleted',
    description: 'It can’t be used to sign in any more.',
  },
} as const;

type ClosedAccountProps = {
  kind: ClosedAccountKind;
  /** For steps inside the login screen, which is already open. */
  onBack?: () => void;
};

export function ClosedAccount({ kind, onBack = leaveAuthStep }: ClosedAccountProps): ReactElement {
  const supportEmail = env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const { hasFailed, openEmailApp } = useOpenEmailApp(supportEmail);
  const canContactSupport = kind === 'suspended' && supportEmail !== undefined;

  useHardwareBack(onBack);

  return (
    <AuthStatus
      {...CLOSED_ACCOUNT[kind]}
      footer={
        <>
          {canContactSupport ? (
            <Button title="Contact support" onPress={() => void openEmailApp()} />
          ) : null}
          <BackToSignIn onPress={onBack} />
        </>
      }
    >
      {canContactSupport && hasFailed ? (
        <Banner variant="error" message={`${AUTH_ERRORS.noSupportEmailApp} ${supportEmail}.`} />
      ) : null}
    </AuthStatus>
  );
}
