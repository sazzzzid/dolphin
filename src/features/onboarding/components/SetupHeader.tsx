import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ArrowLeft } from 'lucide-react-native';

import { IconButton, ProgressBar } from '@/shared/components/ui';

import { PROFILE_SETUP_STEP_COUNT } from '../constants';

type SetupHeaderProps = {
  /** Counts from 1. */
  step: number;
  /** Left out on the first step, which has no back arrow. */
  onBack?: () => void;
};

/** The top of every profile setup step. */
export function SetupHeader({ step, onBack }: SetupHeaderProps): ReactElement {
  return (
    <View className="h-12 flex-row items-center gap-4">
      {onBack ? (
        <IconButton icon={ArrowLeft} accessibilityLabel="Back" onPress={onBack} className="-ml-3" />
      ) : null}
      <ProgressBar
        value={step}
        max={PROFILE_SETUP_STEP_COUNT}
        accessibilityLabel="Profile setup"
        className="flex-1"
      />
    </View>
  );
}
