import type { ReactElement } from 'react';

import { TriangleAlert, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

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
  const { t } = useTranslation(['auth', 'common', 'errors']);
  const isOffline = error.code === 'NETWORK';

  return (
    <AuthStatus
      icon={isOffline ? WifiOff : TriangleAlert}
      tone="muted"
      title={isOffline ? t('verifyEmail.offlineTitle') : t('verifyEmail.failedTitle')}
      description={isOffline ? t('verifyEmail.offlineDescription') : t(toVerifyMessage(error))}
      footer={
        <>
          <Button title={t('common:tryAgain')} onPress={onRetry} />
          <BackToSignIn />
        </>
      }
    />
  );
}
