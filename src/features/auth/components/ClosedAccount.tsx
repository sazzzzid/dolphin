import type { ReactElement } from 'react';

import { Ban, UserX } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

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
    look: { icon: Ban, tone: 'destructive' },
    titleKey: 'closedAccount.suspended.title',
    descriptionKey: 'closedAccount.suspended.description',
  },
  deleted: {
    look: { icon: UserX, tone: 'muted' },
    titleKey: 'closedAccount.deleted.title',
    descriptionKey: 'closedAccount.deleted.description',
  },
} as const;

type ClosedAccountProps = {
  kind: ClosedAccountKind;
  /** For steps inside the login screen, which is already open. */
  onBack?: () => void;
};

export function ClosedAccount({ kind, onBack }: ClosedAccountProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const { look, titleKey, descriptionKey } = CLOSED_ACCOUNT[kind];
  const supportEmail = env.EXPO_PUBLIC_SUPPORT_EMAIL;
  const { hasFailed, openEmailApp } = useOpenEmailApp(supportEmail);
  const canContactSupport = kind === 'suspended' && supportEmail !== undefined;

  const leaveAuthStep = useLeaveAuthStep();
  const leave = onBack ?? leaveAuthStep;

  useHardwareBack(leave);

  return (
    <AuthStatus
      {...look}
      title={t(titleKey)}
      description={t(descriptionKey)}
      footer={
        <>
          {canContactSupport ? (
            <Button title={t('closedAccount.contactSupport')} onPress={() => void openEmailApp()} />
          ) : null}
          <BackToSignIn onPress={leave} />
        </>
      }
    >
      <BannerSlot
        banner={
          canContactSupport && hasFailed
            ? {
                variant: 'error',
                message: t(AUTH_ERRORS.noSupportEmailApp, { email: supportEmail }),
              }
            : null
        }
      />
    </AuthStatus>
  );
}
