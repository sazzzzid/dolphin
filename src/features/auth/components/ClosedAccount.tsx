import type { ReactElement } from 'react';

import { Ban, UserX } from 'lucide-react-native';

import { env } from '@/core/config';
import { BannerSlot } from '@/shared/components/feedback/BannerSlot';
import { Button } from '@/shared/components/ui';

import { AUTH_ERRORS } from '../constants';
import { useHardwareBack } from '../hooks/useHardwareBack';
import { useLeaveAuthStep } from '../hooks/useLeaveAuthStep';
import { useOpenEmailApp } from '../hooks/useOpenEmailApp';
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

export function ClosedAccount({ kind, onBack }: ClosedAccountProps): ReactElement {
  const supportEmail = env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const { hasFailed, openEmailApp } = useOpenEmailApp(supportEmail);
  const canContactSupport = kind === 'suspended' && supportEmail !== undefined;

  const leaveAuthStep = useLeaveAuthStep();
  const leave = onBack ?? leaveAuthStep;

  useHardwareBack(leave);

  return (
    <AuthStatus
      {...CLOSED_ACCOUNT[kind]}
      footer={
        <>
          {canContactSupport ? (
            <Button title="Contact support" onPress={() => void openEmailApp()} />
          ) : null}
          <BackToSignIn onPress={leave} />
        </>
      }
    >
      <BannerSlot
        banner={
          canContactSupport && hasFailed
            ? { variant: 'error', message: `${AUTH_ERRORS.noSupportEmailApp} ${supportEmail}.` }
            : null
        }
      />
    </AuthStatus>
  );
}
