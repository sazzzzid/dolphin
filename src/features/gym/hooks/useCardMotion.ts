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

import { useCardPosition } from './useCardPosition';
import { useCelebration } from './useCelebration';

const SHAKE_STEPS = [-9, 8, -6, 4, 0];
const FLOAT_HALF_MS = 2200;

type Position = ReturnType<typeof useCardPosition>;
type Celebration = ReturnType<typeof useCelebration>;

export type CardMotion = Omit<Position, 'values'> &
  Omit<Celebration, 'values' | 'resetCelebration'> & {
    values: Position['values'] &
      Celebration['values'] & {
        shake: SharedValue<number>;
        /** 0 to 1 and back, over and over. */
        float: SharedValue<number>;
        /** 0 to 1 and back, when an answer arrives. */
        pulse: SharedValue<number>;
      };
    shake: () => void;
    setFloating: (isFloating: boolean) => void;
    pulse: () => void;
  };

/** Everything that moves the membership card. All of it runs on the UI thread. */
export function useCardMotion(): CardMotion {
  const isMotionReduced = useReducedMotion();
  const { values: positionValues, flyAway, ...position } = useCardPosition();
  const { values: celebrationValues, resetCelebration, ...celebration } = useCelebration();
  const shake = useSharedValue(0);
  const float = useSharedValue(0);
  const pulse = useSharedValue(0);

  const shakeOnce = () => {
    if (isMotionReduced) return;
    const step = { duration: motion.slow / SHAKE_STEPS.length };
    shake.set(withSequence(...SHAKE_STEPS.map((offset) => withTiming(offset, step))));
  };

  const pulseOnce = () => {
    if (isMotionReduced) return;
    const half = { duration: motion.base, easing: Easing.inOut(Easing.ease) };
    pulse.set(withSequence(withTiming(1, half), withTiming(0, half)));
  };

  const setFloating = (isFloating: boolean) => {
    if (!isFloating || isMotionReduced) {
      float.set(withTiming(0, { duration: motion.slow }));
      return;
    }
    const drift = { duration: FLOAT_HALF_MS, easing: Easing.inOut(Easing.ease) };
    float.set(withDelay(motion.long, withRepeat(withTiming(1, drift), -1, true)));
  };

  return {
    ...position,
    ...celebration,
    values: { ...positionValues, ...celebrationValues, shake, float, pulse },
    flyAway: () => {
      resetCelebration();
      return flyAway();
    },
    shake: shakeOnce,
    setFloating,
    pulse: pulseOnce,
  };
}
