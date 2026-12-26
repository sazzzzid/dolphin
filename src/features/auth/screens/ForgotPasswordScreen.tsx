import type { ReactElement } from 'react';

import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { StepTransition } from '@/shared/components/layout/StepTransition';

import { AuthHeader } from '../components/AuthHeader';
import { CheckEmail } from '../components/CheckEmail';
import { EmailForm } from '../components/EmailForm';
import { useEmailStep } from '../hooks/useEmailStep';
import { useForgotPassword } from '../hooks/useForgotPassword';
import { useKnownEmail } from '../hooks/useKnownEmail';
import { returnToSignIn } from '../navigation';

export function ForgotPasswordScreen(): ReactElement {
  const request = useForgotPassword();
  const knownEmail = useKnownEmail();
  const { sentTo, isSent, markSent, changeEmail } = useEmailStep();

  const renderStep = () => {
    if (sentTo && isSent) {
      return (
        <CheckEmail kind="reset" email={sentTo} request={request} onChangeEmail={changeEmail} />
      );
    }

    return (
      <ScrollScreen>
        <AuthHeader
          leave="back"
          onLeave={returnToSignIn}
          title="Forgot password"
          description="Enter your account email and we’ll send you a reset link."
        />
        <EmailForm
          defaultEmail={sentTo ?? knownEmail}
          submitTitle="Send reset link"
          request={request}
          isUnderTitle
          onSent={markSent}
        />
      </ScrollScreen>
    );
  };

  return <StepTransition step={sentTo && isSent ? 'sent' : 'form'}>{renderStep()}</StepTransition>;
}
