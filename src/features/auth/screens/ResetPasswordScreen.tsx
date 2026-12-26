import { type ReactElement, useState } from 'react';

import { checkSession } from '@/core/auth';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { StepTransition } from '@/shared/components/layout/StepTransition';

import { AuthHeader } from '../components/AuthHeader';
import { ClosedAccount } from '../components/ClosedAccount';
import { DeadLink } from '../components/DeadLink';
import { PasswordUpdated } from '../components/PasswordUpdated';
import { ResetPasswordForm, type ResetResult } from '../components/ResetPasswordForm';
import { useForgotPassword } from '../hooks/useForgotPassword';
import { useLeaveAuthStep } from '../hooks/useLeaveAuthStep';

type ResetPasswordScreenProps = {
  /** From the email link. `null` when the link had none. */
  token: string | null;
};

export function ResetPasswordScreen({ token }: ResetPasswordScreenProps): ReactElement {
  const newLinkRequest = useForgotPassword();
  const leaveAuthStep = useLeaveAuthStep();
  const [result, setResult] = useState<ResetResult | null>(null);

  const finish = (nextResult: ResetResult) => {
    setResult(nextResult);
    // Saving signs out every device. If this one was signed in to that account, it has to notice.
    if (nextResult === 'saved') void checkSession();
  };

  const renderStep = () => {
    if (result === 'saved') return <PasswordUpdated />;
    if (result === 'deleted') return <ClosedAccount kind="deleted" />;
    if (result === 'maybeSaved') {
      return (
        <DeadLink
          kind="reset"
          description="Your new password may already be saved. Try signing in with it first, or get a new link."
          request={newLinkRequest}
        />
      );
    }
    if (!token || result === 'deadLink') return <DeadLink kind="reset" request={newLinkRequest} />;

    return (
      <ScrollScreen>
        <AuthHeader leave="close" onLeave={leaveAuthStep} title="Choose a new password" />
        <ResetPasswordForm token={token} onFinished={finish} />
      </ScrollScreen>
    );
  };

  return <StepTransition step={result ?? 'form'}>{renderStep()}</StepTransition>;
}
