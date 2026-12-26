import { useEffect, useRef, useState } from 'react';

import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/shared/theme';
import { EASE_OUT } from '@/shared/theme/motion';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';

const MOVE_MS = 750;
const FLIGHT_MS = 620;
const SHAKE_MS = 380;
const SHAKE_STEPS = [-9, 8, -6, 4, 0];
const FLOAT_HALF_MS = 1700;
/** A new page needs a moment to say where its card goes. Until then the old place is kept. */
const LEAVE_DELAY_MS = 200;
const PULSE_MS = 300;

/** When each part of "You're in" starts, counted from the moment the page opens. */
export const CELEBRATION_MS = {
  spin: 450,
  stamp: 1270,
  landing: 1490,
  shine: 1550,
  end: 2650,
} as const;
const SPIN_MS = 1000;
const SHINE_MS = 900;
const BURST_MS = 1070;
/** For a light without a celebration. The card is in its place by then. */
const SHINE_DELAY_MS = 500;

export type CardPlace = { x: number; y: number; width: number };

export type CardMotionValues = {
  opacity: SharedValue<number>;
  /** The top left corner. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  scale: SharedValue<number>;
  /** How far the page under the card is scrolled, because the card moves along. */
  scroll: SharedValue<number>;
  /** 0 to 1 while it flies off the top. */
  flight: SharedValue<number>;
  shake: SharedValue<number>;
  float: SharedValue<number>;
  /** In degrees. */
  spin: SharedValue<number>;
  /** 0 to 1 and back, when the stamp hits the card. */
  thud: SharedValue<number>;
  shine: SharedValue<number>;
  /** 0 to 1 and back, when an answer arrives. */
  pulse: SharedValue<number>;
  burst: SharedValue<number>;
};

export type CardMotion = {
  values: CardMotionValues;
  /** `false` until the stamp of the current request has hit the card. */
  hasStamped: boolean;
  isCelebrating: boolean;
  moveTo: (place: CardPlace, scrolledBy: number) => void;
  /** Waits a moment for the next page to call it, unless `isAtOnce`. */
  leave: (isAtOnce: boolean) => void;
  /** Resolves when the card is gone. */
  flyAway: () => Promise<void>;
  shake: () => void;
  setFloating: (isFloating: boolean) => void;
  pulse: () => void;
  /** Lets a light sweep over the card. */
  shine: () => void;
  /** Returns a function that skips to the end. */
  celebrate: (onStamp: () => void) => () => void;
};

/** Everything that moves the membership card. All of it runs on the UI thread. */
export function useCardMotion(): CardMotion {
  const isMotionReduced = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'stamped' | 'done'>('idle');
  const isShown = useRef(false);
  const hasFlown = useRef(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const opacity = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(1);
  const scroll = useSharedValue(0);
  const flight = useSharedValue(0);
  const shake = useSharedValue(0);
  const float = useSharedValue(0);
  const spin = useSharedValue(0);
  const thud = useSharedValue(0);
  const shine = useSharedValue(0);
  const burst = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const moveTo = (place: CardPlace, scrolledBy: number) => {
    clearTimeout(leaveTimer.current);
    const nextScale = place.width / CARD_WIDTH;
    const glide = { duration: MOVE_MS, easing: EASE_OUT };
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
    opacity.set(withTiming(1, { duration: motion.fast }));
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
      opacity.set(withTiming(0, { duration: motion.fast }));
    }, LEAVE_DELAY_MS);
  };

  const flyAway = async () => {
    setPhase('idle');
    if (isMotionReduced) return;
    hasFlown.current = true;
    flight.set(withTiming(1, { duration: FLIGHT_MS, easing: Easing.bezier(0.5, 0, 0.7, 0.4) }));
    await new Promise((resolve) => setTimeout(resolve, FLIGHT_MS));
  };

  const shakeOnce = () => {
    if (isMotionReduced) return;
    const step = { duration: SHAKE_MS / SHAKE_STEPS.length };
    shake.set(withSequence(...SHAKE_STEPS.map((offset) => withTiming(offset, step))));
  };

  const pulseOnce = () => {
    if (isMotionReduced) return;
    const half = { duration: PULSE_MS / 2 };
    pulse.set(withSequence(withTiming(1, half), withTiming(0, half)));
  };

  const shineOnce = () => {
    if (isMotionReduced) return;
    const sweep = { duration: SHINE_MS, easing: Easing.inOut(Easing.ease) };
    shine.set(0);
    shine.set(withDelay(SHINE_DELAY_MS, withTiming(1, sweep)));
  };

  const setFloating = (isFloating: boolean) => {
    if (!isFloating || isMotionReduced) {
      float.set(withTiming(0, { duration: motion.base }));
      return;
    }
    const drift = { duration: FLOAT_HALF_MS, easing: Easing.inOut(Easing.ease) };
    float.set(withDelay(MOVE_MS, withRepeat(withTiming(1, drift), -1, true)));
  };

  const celebrate = (onStamp: () => void) => {
    if (isMotionReduced) {
      setPhase('done');
      return () => {};
    }
    setPhase('spinning');
    for (const value of [spin, thud, shine, burst]) value.set(0);
    spin.set(
      withDelay(
        CELEBRATION_MS.spin,
        withTiming(360, { duration: SPIN_MS, easing: Easing.bezier(0.5, 0, 0.2, 1) }),
      ),
    );
    thud.set(
      withDelay(
        CELEBRATION_MS.landing,
        withSequence(withTiming(1, { duration: 130 }), withTiming(0, { duration: 130 })),
      ),
    );
    shine.set(
      withDelay(
        CELEBRATION_MS.shine,
        withTiming(1, { duration: SHINE_MS, easing: Easing.inOut(Easing.ease) }),
      ),
    );
    burst.set(
      withDelay(CELEBRATION_MS.landing, withTiming(1, { duration: BURST_MS, easing: EASE_OUT })),
    );
    const stampTimer = setTimeout(() => {
      setPhase('stamped');
      onStamp();
    }, CELEBRATION_MS.stamp);
    const endTimer = setTimeout(() => setPhase('done'), CELEBRATION_MS.end);

    return () => {
      clearTimeout(stampTimer);
      clearTimeout(endTimer);
      setPhase('done');
      for (const value of [spin, thud, shine, burst]) value.set(0);
    };
  };

  return {
    values: { opacity, x, y, scale, scroll, flight, shake, float, spin, thud, shine, burst, pulse },
    hasStamped: phase === 'stamped' || phase === 'done',
    isCelebrating: phase === 'spinning' || phase === 'stamped',
    moveTo,
    leave,
    flyAway,
    shake: shakeOnce,
    setFloating,
    pulse: pulseOnce,
    shine: shineOnce,
    celebrate,
  };
}
