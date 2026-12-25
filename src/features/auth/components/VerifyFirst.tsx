import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Mail } from 'lucide-react-native';

import { Banner } from '@/shared/components/feedback/Banner';
import { Button, Text } from '@/shared/components/ui';

import { useHardwareBack } from '../hooks/useHardwareBack';
import { useResendLink } from '../hooks/useResendLink';
import { useResendVerification } from '../hooks/useResendVerification';
import { AuthStatus } from './AuthStatus';
import { BackToSignIn } from './BackToSignIn';
import { EmailCard } from './EmailCard';
import { LinkSent } from './LinkSent';

type VerifyFirstProps = {
  email: string;
  onBack: () => void;
};

/** The password was right, but the email isn't verified yet. */
export function VerifyFirst({ email, onBack }: VerifyFirstProps): ReactElement {
  const resend = useResendLink(email, useResendVerification());

  useHardwareBack(onBack);

  // The same request carries over, so the next page shows "New link sent" and the countdown.
  if (resend.hasSentLink) {
    return (
      <LinkSent
        kind="verification"
        email={email}
        resend={resend}
        onChangeEmail={onBack}
        onBack={onBack}
      />
    );
  }

  return (
    <AuthStatus
      icon={Mail}
      title="Verify your email first"
      description="You need to verify your email before you can sign in. We can send you a new link."
      footer={
        <>
          <Button
            title="Send a new link"
            isLoading={resend.status === 'sending'}
            disabled={resend.secondsLeft > 0}
            onPress={resend.sendLink}
          />
          <BackToSignIn onPress={onBack} />
        </>
      }
    >
      <View className="gap-4">
        <EmailCard label="Email" email={email} onChange={onBack} />
        {resend.problem ? <Banner {...resend.problem} /> : null}
        {resend.status === 'blocked' ? null : (
          <Text variant="bodySm" className="text-foreground-secondary">
            Your first link may be in your spam folder.
          </Text>
        )}
      </View>
    </AuthStatus>
  );
}
