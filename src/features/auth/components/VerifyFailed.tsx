import type { ReactElement } from 'react';

import { TriangleAlert, WifiOff } from 'lucide-react-native';

import type { AppError } from '@/core/errors';
import { Button } from '@/shared/components/ui';

import { toVerifyMessage } from '../services/authErrors.service';
import { AuthStatus } from './AuthStatus';
import { BackToSignIn } from './BackToSignIn';

type VerifyFailedProps = {
  error: AppError;
  onRetry: () => void;
};

/** The link may be fine, but the request didn't get through. */
export function VerifyFailed({ error, onRetry }: VerifyFailedProps): ReactElement {
  const isOffline = error.code === 'NETWORK';

  return (
    <AuthStatus
      icon={isOffline ? WifiOff : TriangleAlert}
      tone="muted"
      title={isOffline ? 'You’re offline' : 'We couldn’t verify your email'}
      description={
        isOffline
          ? 'Connect to the internet to verify your email. Your link still works until it expires.'
          : toVerifyMessage(error)
      }
      footer={
        <>
          <Button title="Try again" onPress={onRetry} />
          <BackToSignIn />
        </>
      }
    />
  );
}
