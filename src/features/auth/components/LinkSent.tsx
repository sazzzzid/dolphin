import type { ReactElement } from 'react';

import { Mail } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { BannerSlot } from '@/shared/components/feedback/BannerSlot';
import { Fold } from '@/shared/components/layout/Fold';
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
    description: 'linkSent.verification.description',
    emailLabel: 'linkSent.verification.emailLabel',
    newLinkSent: 'linkSent.verification.newLinkSent',
  },
  // Never says whether the account exists.
  reset: {
    description: 'linkSent.reset.description',
    emailLabel: 'linkSent.reset.emailLabel',
    newLinkSent: 'linkSent.reset.newLinkSent',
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
  const { t } = useTranslation(['auth', 'errors']);
  const { status, secondsLeft, sendLink } = resend;
  const { hasFailed: hasNoEmailApp, openEmailApp } = useOpenEmailApp();
  const isCoolingDown = status === 'sent' && secondsLeft > 0;

  const getBanner = () => {
    if (resend.problem) return { ...resend.problem, message: t(resend.problem.message) };
    if (hasNoEmailApp) return { variant: 'error', message: t(AUTH_ERRORS.noEmailApp) } as const;
    return status === 'sent'
      ? ({ variant: 'success', message: t(COPY[kind].newLinkSent) } as const)
      : null;
  };

  useHardwareBack(onChangeEmail);

  return (
    <AuthStatus
      icon={Mail}
      title={t('linkSent.title')}
      description={t(COPY[kind].description)}
      footer={
        <>
          <Button title={t('linkSent.openEmailApp')} onPress={() => void openEmailApp()} />
          <Button
            title={
              isCoolingDown
                ? t('linkSent.sendAgainIn', { time: formatCountdown(secondsLeft) })
                : t('sendNewLink')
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
      <EmailCard label={t(COPY[kind].emailLabel)} email={email} onChange={onChangeEmail} />
      <BannerSlot banner={getBanner()} className="pt-4" />
      <Fold isOpen={status !== 'blocked'}>
        <Text variant="bodySm" className="pt-4 text-foreground-secondary">
          {t('linkSent.spamHint')}
        </Text>
      </Fold>
    </AuthStatus>
  );
}
