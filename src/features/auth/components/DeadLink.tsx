import type { ReactElement } from 'react';

import { Link2Off } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { StepTransition } from '@/shared/components/layout/StepTransition';

import { useEmailStep } from '../hooks/useEmailStep';
import { useKnownEmail } from '../hooks/useKnownEmail';
import type { LinkKind, LinkRequest } from '../hooks/useResendLink';
import { AuthStatus } from './AuthStatus';
import { BackToSignIn } from './BackToSignIn';
import { CheckEmail } from './CheckEmail';
import { EmailForm } from './EmailForm';

type DeadLinkProps = {
  kind: LinkKind;
  description?: string;
  /** Sends a new link. */
  request: LinkRequest;
};

export function DeadLink({ kind, description, request }: DeadLinkProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const knownEmail = useKnownEmail();
  const { sentTo, isSent, markSent, changeEmail } = useEmailStep();

  const renderStep = () => {
    if (sentTo && isSent) {
      return (
        <CheckEmail kind={kind} email={sentTo} request={request} onChangeEmail={changeEmail} />
      );
    }

    return (
      <AuthStatus
        icon={Link2Off}
        tone="muted"
        title={t('deadLink.title')}
        description={description ?? t('deadLink.description')}
        footer={<BackToSignIn />}
      >
        <EmailForm
          defaultEmail={sentTo ?? knownEmail}
          submitTitle={kind === 'reset' ? t('sendResetLink') : t('sendNewLink')}
          request={request}
          onSent={markSent}
        />
      </AuthStatus>
    );
  };

  return <StepTransition step={sentTo && isSent ? 'sent' : 'form'}>{renderStep()}</StepTransition>;
}
