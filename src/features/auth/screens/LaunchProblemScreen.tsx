import type { ReactElement } from 'react';

import { TriangleAlert, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { startSession } from '@/core/auth';
import { Button } from '@/shared/components/ui';

import { AuthStatus } from '../components/AuthStatus';

const PROBLEM = {
  offline: {
    icon: WifiOff,
    titleKey: 'launchProblem.offline.title',
    descriptionKey: 'launchProblem.offline.description',
    retryKey: 'launchProblem.offline.retry',
  },
  failed: {
    icon: TriangleAlert,
    titleKey: 'launchProblem.failed.title',
    descriptionKey: 'launchProblem.failed.description',
    retryKey: 'launchProblem.failed.retry',
  },
} as const;

/** The stored login couldn't be checked, so the app can't open yet. */
export function LaunchProblemScreen({ problem }: { problem: keyof typeof PROBLEM }): ReactElement {
  const { t } = useTranslation(['auth']);
  const { icon, titleKey, descriptionKey, retryKey } = PROBLEM[problem];

  return (
    <AuthStatus
      icon={icon}
      title={t(titleKey)}
      description={t(descriptionKey)}
      tone="muted"
      footer={<Button title={t(retryKey)} onPress={() => void startSession()} />}
    />
  );
}
