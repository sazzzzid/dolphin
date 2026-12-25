import type { ReactElement } from 'react';

import { TriangleAlert, WifiOff } from 'lucide-react-native';

import { startSession } from '@/core/auth';
import { Button } from '@/shared/components/ui';

import { AuthStatus } from '../components/AuthStatus';

const PROBLEM = {
  offline: {
    icon: WifiOff,
    title: 'You’re offline',
    description: 'You’re still signed in. Connect to the internet to carry on.',
    retryTitle: 'Retry',
  },
  failed: {
    icon: TriangleAlert,
    title: 'We couldn’t open the app',
    description: 'Something went wrong on our side. Please try again.',
    retryTitle: 'Try again',
  },
} as const;

/** The stored login couldn't be checked, so the app can't open yet. */
export function LaunchProblemScreen({ problem }: { problem: keyof typeof PROBLEM }): ReactElement {
  const { retryTitle, ...page } = PROBLEM[problem];

  return (
    <AuthStatus
      {...page}
      tone="muted"
      footer={<Button title={retryTitle} onPress={() => void startSession()} />}
    />
  );
}
