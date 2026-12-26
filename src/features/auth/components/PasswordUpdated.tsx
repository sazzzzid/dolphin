import type { ReactElement } from 'react';

import { CircleCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/ui';

import { useHardwareBack } from '../hooks/useHardwareBack';
import { useLeaveAuthStep } from '../hooks/useLeaveAuthStep';
import { AuthStatus } from './AuthStatus';

export function PasswordUpdated(): ReactElement {
  const { t } = useTranslation(['auth']);
  const leaveAuthStep = useLeaveAuthStep();

  // Back would otherwise return to "Check your email", which is finished.
  useHardwareBack(leaveAuthStep);

  return (
    <AuthStatus
      icon={CircleCheck}
      title={t('passwordUpdated.title')}
      description={t('passwordUpdated.description')}
      footer={<Button title={t('signIn')} onPress={leaveAuthStep} />}
    />
  );
}
