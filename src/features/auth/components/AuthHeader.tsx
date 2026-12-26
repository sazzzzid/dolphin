import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ArrowLeft, X } from 'lucide-react-native';

import { PageTitle } from '@/shared/components/layout/PageTitle';
import { IconButton } from '@/shared/components/ui';

const LEAVE = {
  back: { icon: ArrowLeft, accessibilityLabel: 'Back' },
  close: { icon: X, accessibilityLabel: 'Close' },
} as const;

type AuthHeaderProps = {
  leave: keyof typeof LEAVE;
  onLeave: () => void;
  title: string;
  description?: string;
};

export function AuthHeader({ leave, onLeave, title, description }: AuthHeaderProps): ReactElement {
  return (
    <View className="mb-6">
      <IconButton {...LEAVE[leave]} onPress={onLeave} className="-ml-3" />
      <PageTitle title={title} description={description} className="mt-1" />
    </View>
  );
}
