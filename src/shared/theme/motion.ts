import {
  cubicBezier,
  Easing,
  type EntryExitAnimationFunction,
  type SharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from './tokens';

/** Starts and lands softly. For things that travel from one place to another. */
export const EASE_IN_OUT = Easing.bezier(0.4, 0, 0.2, 1);
/** Starts fast and lands softly. For things that arrive. */
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
/** The same for CSS transitions and animations. */
export const CSS_EASE_OUT = cubicBezier(0.2, 0.8, 0.2, 1);

const PAGE_OUT_DISTANCE = 70;

/** Forward goes on to the next page of a flow, and back returns to the one before. */
export type PageDirection = 'forward' | 'back';

/**
 * The old page of a flow slides away: to the left when going forward. The direction is a shared
 * value, because a page that is removed can't get new props any more.
 */
export function createPageExit(isBack: SharedValue<boolean>): EntryExitAnimationFunction {
  return () => {
    'worklet';
    const timing = { duration: motion.slow, easing: EASE_IN_OUT };
    return {
      initialValues: { opacity: 1, transform: [{ translateX: 0 }] },
      animations: {
        opacity: withTiming(0, timing),
        transform: [
          { translateX: withTiming(isBack.get() ? PAGE_OUT_DISTANCE : -PAGE_OUT_DISTANCE, timing) },
        ],
      },
    };
  };
}

/** The parts of the new page slide in from the other side, one shortly after the other. */
export const BLOCK_ENTRANCE = {
  distance: 90,
  durationMs: motion.gentle,
  /** The first part waits until the old page is mostly gone. */
  getDelayMs: (order: number): number => 200 + order * 90,
} as const;
