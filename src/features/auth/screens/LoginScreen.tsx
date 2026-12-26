import { type ReactElement, useEffect, useState } from 'react';
import { View } from 'react-native';

import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { forgetEndReason, type SessionEndReason, useSessionStore } from '@/core/auth';
import { HideWithKeyboard } from '@/shared/components/layout/HideWithKeyboard';
import { ScrollScreen } from '@/shared/components/layout/ScrollScreen';
import { StepTransition } from '@/shared/components/layout/StepTransition';
import { Text } from '@/shared/components/ui';

import { ClosedAccount } from '../components/ClosedAccount';
import { LinkPrompt } from '../components/LinkPrompt';
import { LoginForm } from '../components/LoginForm';
import { Logo } from '../components/Logo';
import { VerifyFirst } from '../components/VerifyFirst';
import { AUTH_ERRORS } from '../constants';
import type { LoginBlock } from '../services/authErrors.service';

const NOTICE = {
  expired: AUTH_ERRORS.sessionExpired,
  revoked: AUTH_ERRORS.sessionRevoked,
} as const;

function readLastSession(): { reason: SessionEndReason | null; email: string } {
  const session = useSessionStore.getState();
  return session.status === 'signedOut'
    ? { reason: session.reason, email: session.email ?? '' }
    : { reason: null, email: '' };
}

/** A suspended or deleted account gets its own page, not a notice. */
function toFirstBlock(reason: SessionEndReason | null): LoginBlock | null {
  return reason === 'suspended' || reason === 'deleted' ? reason : null;
}

export function LoginScreen(): ReactElement {
  const { t } = useTranslation(['auth']);
  // Kept here, because the store forgets it as soon as this screen shows it.
  const [lastSession] = useState(readLastSession);
  const [endReason, setEndReason] = useState(lastSession.reason);
  const [block, setBlock] = useState(() => toFirstBlock(endReason));
  const [email, setEmail] = useState(lastSession.email);
  const showForm = () => setBlock(null);

  useEffect(() => forgetEndReason(), []);

  const showBlock = (nextBlock: LoginBlock, blockedEmail: string) => {
    setEmail(blockedEmail);
    setEndReason(null);
    setBlock(nextBlock);
  };

  const renderStep = () => {
    if (block === 'unverified') return <VerifyFirst email={email} onBack={showForm} />;
    if (block) return <ClosedAccount kind={block} onBack={showForm} />;
    return (
      <ScrollScreen
        footer={
          <LinkPrompt
            question={t('login.newHere')}
            linkTitle={t('createAccount')}
            onPress={() => router.navigate('/register')}
          />
        }
      >
        <HideWithKeyboard>
          <View className="pb-3 pt-5">
            <Logo />
          </View>
        </HideWithKeyboard>
        <Text variant="h1" className="mb-6 mt-5">
          {t('signIn')}
        </Text>
        <LoginForm
          defaultEmail={email}
          notice={endReason === 'expired' || endReason === 'revoked' ? t(NOTICE[endReason]) : null}
          onBlocked={showBlock}
        />
      </ScrollScreen>
    );
  };

  return <StepTransition step={block ?? 'form'}>{renderStep()}</StepTransition>;
}
