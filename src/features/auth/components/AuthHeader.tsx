import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ArrowLeft, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PageTitle } from '@/shared/components/layout/PageTitle';
import { IconButton } from '@/shared/components/ui';

const LEAVE = {
  back: { icon: ArrowLeft, labelKey: 'back' },
  close: { icon: X, labelKey: 'close' },
} as const;

type AuthHeaderProps = {
  leave: keyof typeof LEAVE;
  onLeave: () => void;
  title: string;
  description?: string;
};

export function AuthHeader({ leave, onLeave, title, description }: AuthHeaderProps): ReactElement {
  const { t } = useTranslation(['common']);
  return (
    <View className="mb-6">
      <IconButton
        icon={LEAVE[leave].icon}
        accessibilityLabel={t(LEAVE[leave].labelKey)}
        onPress={onLeave}
        className="-ml-3"
      />
      <PageTitle title={title} description={description} className="mt-1" />
    </View>
  );
}
