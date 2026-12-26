import type { ReactElement } from 'react';

import { Link2Off } from 'lucide-react-native';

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

export function DeadLink({
  kind,
  description = 'Links work once, for 30 minutes. A newer link also cancels the old one.',
  request,
}: DeadLinkProps): ReactElement {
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
        title="This link no longer works"
        description={description}
        footer={<BackToSignIn />}
      >
        <EmailForm
          defaultEmail={sentTo ?? knownEmail}
          submitTitle={kind === 'reset' ? 'Send reset link' : 'Send a new link'}
          request={request}
          onSent={markSent}
        />
      </AuthStatus>
    );
  };

  return <StepTransition step={sentTo && isSent ? 'sent' : 'form'}>{renderStep()}</StepTransition>;
}
