import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation(['auth']);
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
            question={t('register.haveAccount')}
            linkTitle={t('signIn')}
            onPress={returnToSignIn}
          />
        }
      >
        <PageTitle
          title={t('createAccount')}
          description={t('register.description')}
          className="mb-6 mt-5"
        />
        <RegisterForm registeredEmail={sentTo} onRegistered={markSent} />
      </ScrollScreen>
    );
  };

  return <StepTransition step={sentTo && isSent ? 'sent' : 'form'}>{renderStep()}</StepTransition>;
}
