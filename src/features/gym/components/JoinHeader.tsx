import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/components/ui';

import { SignOutButton } from './SignOutButton';

type JoinHeaderProps = { title: string; description: string };

export function JoinHeader({ title, description }: JoinHeaderProps): ReactElement {
  return (
    <View className="pt-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="h1" className="shrink">
          {title}
        </Text>
        <SignOutButton />
      </View>
      <Text className="text-foreground-secondary">{description}</Text>
    </View>
  );
}
