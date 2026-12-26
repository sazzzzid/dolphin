import { useWindowDimensions } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';

/** Wider would look lost on a tablet. */
const MAX_WIDTH = 400;
const MIN_WIDTH = 220;
const SIDE_SPACE = 16;
/** What the page with the codes needs besides the card, on a phone with little height. */
const CODES_PAGE_HEIGHT = 428;
/** From this height on, everything fits in its normal size. */
const ROOMY_HEIGHT = 700;

type CardWidths = {
  /** With some space on both sides. */
  normal: number;
  codes: number;
  waiting: number;
  result: number;
  /** `false` on a small phone, where the keypad and the card have to be smaller. */
  isRoomy: boolean;
};

/** How wide the card is on each page. */
export function useCardWidth(): CardWidths {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const heightLeft = height - top - bottom;
  const result = Math.min(width - 2 * SIDE_SPACE, MAX_WIDTH);
  const normal = result - 2 * SIDE_SPACE;
  const isRoomy = heightLeft >= ROOMY_HEIGHT;
  const fitting = ((heightLeft - CODES_PAGE_HEIGHT) * CARD_WIDTH) / CARD_HEIGHT;

  return {
    normal,
    codes: isRoomy ? normal : Math.min(normal, Math.max(MIN_WIDTH, fitting)),
    waiting: normal * 0.9,
    result,
    isRoomy,
  };
}
