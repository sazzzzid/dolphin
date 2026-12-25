import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Mail } from 'lucide-react-native';

import { Banner } from '@/shared/components/feedback/Banner';
import { Button, Text } from '@/shared/components/ui';

import { AUTH_ERRORS } from '../constants';
import { useHardwareBack } from '../hooks/useHardwareBack';
import { useOpenEmailApp } from '../hooks/useOpenEmailApp';
import type { LinkKind, ResendLink } from '../hooks/useResendLink';
import { formatCountdown } from '../services/countdown.service';
import { AuthStatus } from './AuthStatus';
import { BackToSignIn } from './BackToSignIn';
import { EmailCard } from './EmailCard';

const COPY = {
  verification: {
    description:
      'Open the link we sent you to finish creating your account. It works once, for 30 minutes.',
    emailLabel: 'Sent to',
    newLinkSent: 'New link sent. The old link no longer works.',
  },
  // Never says whether the account exists.
  reset: {
    description:
      'If this email has an account, we sent a reset link. It works once, for 30 minutes.',
    emailLabel: 'Email',
    newLinkSent: 'If this email has an account, we sent a new link. The old link no longer works.',
  },
} as const;

type LinkSentProps = {
  email: string;
  kind: LinkKind;
  resend: ResendLink;
  onChangeEmail: () => void;
  /** For steps inside the login screen, which is already open. */
  onBack?: () => void;
};

/** The "Check your email" page. */
export function LinkSent({
  email,
  kind,
  resend,
  onChangeEmail,
  onBack,
}: LinkSentProps): ReactElement {
  const { status, secondsLeft, sendLink } = resend;
  const { hasFailed: hasNoEmailApp, openEmailApp } = useOpenEmailApp();
  const isCoolingDown = status === 'sent' && secondsLeft > 0;
  const problem =
    resend.problem ??
    (hasNoEmailApp ? ({ variant: 'error', message: AUTH_ERRORS.noEmailApp } as const) : null);

  useHardwareBack(onChangeEmail);

  return (
    <AuthStatus
      icon={Mail}
      title="Check your email"
      description={COPY[kind].description}
      footer={
        <>
          <Button title="Open email app" onPress={() => void openEmailApp()} />
          <Button
            title={
              isCoolingDown ? `Send again in ${formatCountdown(secondsLeft)}` : 'Send a new link'
            }
            variant="secondary"
            isLoading={status === 'sending'}
            disabled={secondsLeft > 0}
            onPress={sendLink}
          />
          <BackToSignIn onPress={onBack} />
        </>
      }
    >
      <View className="gap-4">
        <EmailCard label={COPY[kind].emailLabel} email={email} onChange={onChangeEmail} />
        {problem ? <Banner {...problem} /> : null}
        {status === 'sent' && !problem ? (
          <Banner variant="success" message={COPY[kind].newLinkSent} />
        ) : null}
        {status === 'blocked' ? null : (
          <Text variant="bodySm" className="text-foreground-secondary">
            Can’t find it? Check your spam folder.
          </Text>
        )}
      </View>
    </AuthStatus>
  );
}
