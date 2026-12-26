import { useState } from 'react';

import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/shared/theme';
import { EASE_OUT } from '@/shared/theme/motion';

/** When each part of "You're in" starts, counted from the moment the page opens. */
export const CELEBRATION_MS = {
  spin: 600,
  stamp: 1750,
  landing: 2050,
  shine: 2150,
  end: 3600,
} as const;
const SPIN_MS = 1400;
const BURST_MS = 1400;
const SHINE_MS = 1300;
/** For a light without a celebration. The card is in its place by then. */
const SHINE_DELAY_MS = 800;

const SWEEP = { duration: SHINE_MS, easing: Easing.inOut(Easing.ease) };

type Celebration = {
  values: {
    /** In degrees. */
    spin: SharedValue<number>;
    /** 0 to 1 and back, when the stamp hits the card. */
    thud: SharedValue<number>;
    shine: SharedValue<number>;
    burst: SharedValue<number>;
  };
  /** `false` until the stamp of the current request has hit the card. */
  hasStamped: boolean;
  isCelebrating: boolean;
  /** Returns a function that skips to the end. */
  celebrate: (onStamp: () => void) => () => void;
  /** For a new request, which can be celebrated again. */
  resetCelebration: () => void;
  /** Only lets the light sweep over the card. */
  shine: () => void;
};

/** What the membership card does when the gym says yes: spin, stamp, light and sparks. */
export function useCelebration(): Celebration {
  const isMotionReduced = useReducedMotion();
  const [phase, setPhase] = useState<'idle' | 'spinning' | 'stamped' | 'done'>('idle');
  const spin = useSharedValue(0);
  const thud = useSharedValue(0);
  const shine = useSharedValue(0);
  const burst = useSharedValue(0);

  const rewind = () => {
    for (const value of [spin, thud, shine, burst]) value.set(0);
  };

  const celebrate = (onStamp: () => void) => {
    if (isMotionReduced) {
      setPhase('done');
      return () => {};
    }
    setPhase('spinning');
    rewind();
    const turn = { duration: SPIN_MS, easing: Easing.bezier(0.5, 0, 0.2, 1) };
    const hit = { duration: motion.fast };
    spin.set(withDelay(CELEBRATION_MS.spin, withTiming(360, turn)));
    thud.set(
      withDelay(CELEBRATION_MS.landing, withSequence(withTiming(1, hit), withTiming(0, hit))),
    );
    shine.set(withDelay(CELEBRATION_MS.shine, withTiming(1, SWEEP)));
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
      rewind();
    };
  };

  const shineOnce = () => {
    if (isMotionReduced) return;
    shine.set(0);
    shine.set(withDelay(SHINE_DELAY_MS, withTiming(1, SWEEP)));
  };

  return {
    values: { spin, thud, shine, burst },
    hasStamped: phase === 'stamped' || phase === 'done',
    isCelebrating: phase === 'spinning' || phase === 'stamped',
    celebrate,
    resetCelebration: () => setPhase('idle'),
    shine: shineOnce,
  };
}
