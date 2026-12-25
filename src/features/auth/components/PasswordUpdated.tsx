import type { ReactElement } from 'react';

import { CircleCheck } from 'lucide-react-native';

import { Button } from '@/shared/components/ui';

import { useHardwareBack } from '../hooks/useHardwareBack';
import { leaveAuthStep } from '../navigation';
import { AuthStatus } from './AuthStatus';

export function PasswordUpdated(): ReactElement {
  // Back would otherwise return to "Check your email", which is finished.
  useHardwareBack(leaveAuthStep);

  return (
    <AuthStatus
      icon={CircleCheck}
      title="Password updated"
      description="You’ve been signed out on all your devices. Sign in with your new password."
      footer={<Button title="Sign in" onPress={leaveAuthStep} />}
    />
  );
}
