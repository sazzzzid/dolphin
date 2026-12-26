import { type ReactElement, useEffect } from 'react';

import { CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { useSessionStore } from '@/core/auth';
import { toAppError } from '@/core/errors';
import { StepTransition } from '@/shared/components/layout/StepTransition';
import { Button } from '@/shared/components/ui';

import { AuthStatus } from '../components/AuthStatus';
import { ClosedAccount } from '../components/ClosedAccount';
import { DeadLink } from '../components/DeadLink';
import { VerifyFailed } from '../components/VerifyFailed';
import { VerifyingEmail } from '../components/VerifyingEmail';
import { useLeaveAuthStep } from '../hooks/useLeaveAuthStep';
import { useResendVerification } from '../hooks/useResendVerification';
import { useVerifyEmail } from '../hooks/useVerifyEmail';
import { toVerifyFailure } from '../services/authErrors.service';

type VerifyEmailScreenProps = {
  /** From the email link. `null` when the link had none. */
  token: string | null;
};

export function VerifyEmailScreen({ token }: VerifyEmailScreenProps): ReactElement {
  const { t } = useTranslation(['auth', 'common']);
  const { mutate: verifyEmail, error, isPending, isSuccess } = useVerifyEmail();
  // 'idle' lasts one frame, before the request starts, and looks the same as 'pending'.
  const step = isSuccess ? 'verified' : isPending || !error ? 'verifying' : 'problem';
  const resendRequest = useResendVerification();
  const leaveAuthStep = useLeaveAuthStep();
  const isSignedIn = useSessionStore((session) => session.status === 'signedIn');

  // Opening the link is the user's action, so there is no button to start this from.
  useEffect(() => {
    if (token) verifyEmail({ token });
  }, [token, verifyEmail]);

  const renderStep = () => {
    if (!token) return <DeadLink kind="verification" request={resendRequest} />;
    if (isSuccess) {
      return (
        <AuthStatus
          icon={CircleCheck}
          title={t('verifyEmail.verified')}
          description={
            isSignedIn
              ? t('verifyEmail.signedInDescription')
              : t('verifyEmail.signedOutDescription')
          }
          footer={
            <Button
              title={isSignedIn ? t('common:continue') : t('signIn')}
              onPress={leaveAuthStep}
            />
          }
        />
      );
    }
    if (isPending || !error) return <VerifyingEmail />;

    const appError = toAppError(error);
    const failure = toVerifyFailure(appError);
    if (failure === 'deadLink') return <DeadLink kind="verification" request={resendRequest} />;
    if (failure === 'suspended' || failure === 'deleted') return <ClosedAccount kind={failure} />;
    return <VerifyFailed error={appError} onRetry={() => verifyEmail({ token })} />;
  };

  return <StepTransition step={step}>{renderStep()}</StepTransition>;
}
