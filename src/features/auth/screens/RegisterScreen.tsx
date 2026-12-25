import type { ReactElement } from 'react';

import { AuthScreen } from '../components/AuthScreen';
import { CheckEmail } from '../components/CheckEmail';
import { LinkPrompt } from '../components/LinkPrompt';
import { PageTitle } from '../components/PageTitle';
import { RegisterForm } from '../components/RegisterForm';
import { useEmailStep } from '../hooks/useEmailStep';
import { useResendVerification } from '../hooks/useResendVerification';
import { returnToSignIn } from '../navigation';

export function RegisterScreen(): ReactElement {
  const resendRequest = useResendVerification();
  const { sentTo, isSent, markSent, changeEmail } = useEmailStep();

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
    <AuthScreen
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
    </AuthScreen>
  );
}
