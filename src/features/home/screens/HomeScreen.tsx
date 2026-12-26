import type { ReactElement } from 'react';

import { Screen } from '@/shared/components/layout/Screen';
import { CardPlace, useCardLabel, useCardWidth } from '@/features/gym';

/** The membership card. What else goes here isn't designed yet. */
export function HomeScreen(): ReactElement {
  const cardLabel = useCardLabel();
  const { normal: cardWidth } = useCardWidth();

  return (
    <Screen edges={[]} className="items-center pt-6">
      <CardPlace width={cardWidth} label={cardLabel} leavesAtOnce />
    </Screen>
  );
}
