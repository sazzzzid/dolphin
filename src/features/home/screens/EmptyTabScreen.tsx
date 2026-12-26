import type { ReactElement } from 'react';

import { Screen } from '@/shared/components/layout/Screen';
import { Text } from '@/shared/components/ui';

type EmptyTabScreenProps = { title: string };

/** Names a tab whose page isn't designed yet. */
export function EmptyTabScreen({ title }: EmptyTabScreenProps): ReactElement {
  return (
    <Screen edges={[]} className="px-4 pt-4">
      <Text variant="h1">{title}</Text>
    </Screen>
  );
}
