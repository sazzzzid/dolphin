import type { ReactElement } from 'react';
import { View } from 'react-native';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';
import { useCardPlace } from '../hooks/useCardPlace';

type CardPlaceProps = {
  width: number;
  /** For screen readers. Left out where the card is only a decoration. */
  label?: string;
  /** Not for a page of a flow, where the card goes on to the next page. */
  leavesAtOnce?: boolean;
};

/** Keeps a place free on a page that doesn't scroll. The membership card moves there. */
export function CardPlace({ width, label, leavesAtOnce }: CardPlaceProps): ReactElement {
  const place = useCardPlace({ showsDraft: false, leavesAtOnce });

  return (
    <View
      {...place}
      collapsable={false}
      accessible={label !== undefined}
      accessibilityRole={label === undefined ? undefined : 'image'}
      accessibilityLabel={label}
      style={{ width, height: (width * CARD_HEIGHT) / CARD_WIDTH }}
    />
  );
}
