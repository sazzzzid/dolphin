import type { ReactElement } from 'react';

import { PageTitle } from '@/shared/components/layout/PageTitle';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { StepTransition } from '@/shared/components/layout/StepTransition';

import { CheckEmail } from '../components/CheckEmail';
import { LinkPrompt } from '../components/LinkPrompt';
import { RegisterForm } from '../components/RegisterForm';
import { useEmailStep } from '../hooks/useEmailStep';
import { useResendVerification } from '../hooks/useResendVerification';
import { returnToSignIn } from '../navigation';

export function RegisterScreen(): ReactElement {
  const resendRequest = useResendVerification();
  const { sentTo, isSent, markSent, changeEmail } = useEmailStep();

  const renderStep = () => {
    if (sentTo && isSent) {
      return (
        <CheckEmail
          kind="verification"
          email={sentTo}
          request={resendRequest}
          onChangeEmail={changeEmail}
        />
      );
    }

    return (
      <ScrollScreen
        footer={
          <LinkPrompt
            question="Already have an account?"
            linkTitle="Sign in"
            onPress={returnToSignIn}
          />
        }
      >
        <PageTitle
          title="Create account"
          description="You’ll confirm your email before you sign in."
          className="mb-6 mt-5"
        />
        <RegisterForm registeredEmail={sentTo} onRegistered={markSent} />
      </ScrollScreen>
    );
  };

  return <StepTransition step={sentTo && isSent ? 'sent' : 'form'}>{renderStep()}</StepTransition>;
}
