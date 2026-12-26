import type { ReactElement } from 'react';

import { useTranslation } from 'react-i18next';

import { useSessionStore } from '@/core/auth';
import { Button } from '@/shared/components/ui';

import { useLeaveAuthStep } from '../hooks/useLeaveAuthStep';

type BackToSignInProps = {
  /** For steps inside the login screen, which is already open. */
  onPress?: () => void;
};

export function BackToSignIn({ onPress }: BackToSignInProps): ReactElement {
  const { t } = useTranslation(['auth']);
  const leaveAuthStep = useLeaveAuthStep();
  // An email link can also open while someone is signed in.
  const isSignedIn = useSessionStore((session) => session.status === 'signedIn');

  return (
    <Button
      title={isSignedIn ? t('backToApp') : t('backToSignIn')}
      variant="ghost"
      accessibilityRole="link"
      onPress={onPress ?? leaveAuthStep}
    />
  );
}
