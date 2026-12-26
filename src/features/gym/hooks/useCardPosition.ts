import { useEffect, useRef } from 'react';

import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/shared/theme';
import { EASE_IN_OUT } from '@/shared/theme/motion';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';

/** A new page needs a moment to say where its card goes. Until then the old place is kept. */
const LEAVE_DELAY_MS = 200;

type CardPlace = { x: number; y: number; width: number };

type CardPosition = {
  values: {
    opacity: SharedValue<number>;
    /** The top left corner. */
    x: SharedValue<number>;
    y: SharedValue<number>;
    scale: SharedValue<number>;
    /** How far the page under the card is scrolled, because the card moves along. */
    scroll: SharedValue<number>;
    /** 0 to 1 while it flies off the top. */
    flight: SharedValue<number>;
  };
  moveTo: (place: CardPlace, scrolledBy: number) => void;
  /** Waits a moment for the next page to call it, unless `isAtOnce`. */
  leave: (isAtOnce: boolean) => void;
  /** Resolves when the card is gone. */
  flyAway: () => Promise<void>;
};

/** Where the membership card is, and how it gets from one page to the next. */
export function useCardPosition(): CardPosition {
  const isMotionReduced = useReducedMotion();
  const isShown = useRef(false);
  const hasFlown = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const opacity = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(1);
  const scroll = useSharedValue(0);
  const flight = useSharedValue(0);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const moveTo = (place: CardPlace, scrolledBy: number) => {
    clearTimeout(leaveTimer.current);
    const nextScale = place.width / CARD_WIDTH;
    const glide = { duration: motion.long, easing: EASE_IN_OUT };
    const isMoving = isShown.current && !isMotionReduced;
    scroll.set(scrolledBy);
    if (hasFlown.current) {
      // It left at the top, so it comes back from there.
      flight.set(0);
      x.set(place.x);
      scale.set(nextScale);
      y.set(isMoving ? -CARD_HEIGHT * nextScale : place.y);
      hasFlown.current = false;
    }
    x.set(isMoving ? withTiming(place.x, glide) : place.x);
    y.set(isMoving ? withTiming(place.y, glide) : place.y);
    scale.set(isMoving ? withTiming(nextScale, glide) : nextScale);
    opacity.set(withTiming(1, { duration: motion.base }));
    isShown.current = true;
  };

  const leave = (isAtOnce: boolean) => {
    clearTimeout(leaveTimer.current);
    if (isAtOnce) {
      isShown.current = false;
      opacity.set(0);
      return;
    }
    leaveTimer.current = setTimeout(() => {
      isShown.current = false;
      opacity.set(withTiming(0, { duration: motion.base }));
    }, LEAVE_DELAY_MS);
  };

  const flyAway = async () => {
    if (isMotionReduced) return;
    hasFlown.current = true;
    flight.set(withTiming(1, { duration: motion.long, easing: Easing.bezier(0.5, 0, 0.7, 0.4) }));
    await new Promise((resolve) => setTimeout(resolve, motion.long));
  };

  return { values: { opacity, x, y, scale, scroll, flight }, moveTo, leave, flyAway };
}
