import type { ReactElement } from 'react';

import { useSessionStore } from '@/core/auth';
import { Button } from '@/shared/components/ui';

import { leaveAuthStep } from '../navigation';

type BackToSignInProps = {
  /** For steps inside the login screen, which is already open. */
  onPress?: () => void;
};

export function BackToSignIn({ onPress = leaveAuthStep }: BackToSignInProps): ReactElement {
  // An email link can also open while someone is signed in.
  const isSignedIn = useSessionStore((session) => session.status === 'signedIn');

  return (
    <Button
      title={isSignedIn ? 'Back to the app' : 'Back to sign in'}
      variant="ghost"
      accessibilityRole="link"
      onPress={onPress}
    />
  );
}
