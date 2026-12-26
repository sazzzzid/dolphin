import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type PageTitleProps = {
  title: string;
  description?: string;
  className?: string;
};

export function PageTitle({ title, description, className }: PageTitleProps): ReactElement {
  return (
    <View className={cn('gap-2', className)}>
      <Text variant="h1">{title}</Text>
      {description ? <Text className="text-foreground-secondary">{description}</Text> : null}
    </View>
  );
}
