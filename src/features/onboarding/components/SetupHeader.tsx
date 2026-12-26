import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ArrowLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { IconButton, ProgressBar } from '@/shared/components/ui';
import { CardPlace } from '@/features/gym';

import { SMALL_CARD_WIDTH } from '../constants';

type SetupHeaderProps = {
  /** Counts from 1. */
  step: number;
  stepCount: number;
  /** `null` on the first question, which has no back arrow. */
  onBack: (() => void) | null;
};

/** The top of every question. It stays while the questions change. */
export function SetupHeader({ step, stepCount, onBack }: SetupHeaderProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'common']);
  return (
    <View className="h-14 flex-row items-center gap-3 px-4">
      <View className="-ms-3 size-12">
        {onBack ? (
          <IconButton icon={ArrowLeft} accessibilityLabel={t('common:back')} onPress={onBack} />
        ) : null}
      </View>
      <ProgressBar
        value={step}
        max={stepCount}
        accessibilityLabel={t('progress')}
        className="flex-1"
      />
      <CardPlace width={SMALL_CARD_WIDTH} />
    </View>
  );
}
