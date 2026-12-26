import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';
import { useCardPlace } from '../hooks/useCardPlace';

/** Keeps a place free on a page that doesn't scroll. The membership card moves there. */
export function CardPlace({ width }: { width: number }): ReactElement {
  const place = useCardPlace({ showsDraft: false });

  return (
    <View
      {...place}
      collapsable={false}
      style={{ width, height: (width * CARD_HEIGHT) / CARD_WIDTH }}
    />
  );
}
