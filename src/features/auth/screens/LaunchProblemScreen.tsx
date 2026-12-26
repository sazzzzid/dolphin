import { TriangleAlert, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/shared/components/ui';

import { AuthStatus } from '../components/AuthStatus';

import type { ReactElement } from 'react';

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

type LaunchProblemScreenProps = {
  problem: keyof typeof PROBLEM;
  onRetry: () => void;
  /** Left out when the login itself couldn't be checked. */
  onSignOut?: () => void;
  isSigningOut?: boolean;
};

/** The stored login couldn't be checked, or the profile didn't load, so the app can't open yet. */
export function LaunchProblemScreen({
  problem,
  onRetry,
  onSignOut,
  isSigningOut = false,
}: LaunchProblemScreenProps): ReactElement {
  const { t } = useTranslation(['auth', 'common']);
  const { icon, titleKey, descriptionKey, retryKey } = PROBLEM[problem];

  return (
    <AuthStatus
      icon={icon}
      title={t(titleKey)}
      description={t(descriptionKey)}
      tone="muted"
      footer={
        <>
          <Button title={t(retryKey)} disabled={isSigningOut} onPress={onRetry} />
          {onSignOut ? (
            <Button
              title={t('common:signOut')}
              variant="ghost"
              isLoading={isSigningOut}
              onPress={onSignOut}
            />
          ) : null}
        </>
      }
    />
  );
}
