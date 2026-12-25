import type { ReactElement } from 'react';

import { LoaderCircle } from 'lucide-react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

type SpinnerProps = {
  color: string;
  size?: 20 | 24 | 32;
};

const SPIN: CSSAnimationProperties = {
  animationName: {
    from: { transform: [{ rotate: '0deg' }] },
    to: { transform: [{ rotate: '360deg' }] },
  },
  animationDuration: '1s',
  animationIterationCount: 'infinite',
  animationTimingFunction: 'linear',
};

/** Decorative. The text next to it tells screen readers what is loading. */
export function Spinner({ color, size = 20 }: SpinnerProps): ReactElement {
  const isMotionReduced = useReducedMotion();

  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={isMotionReduced ? undefined : SPIN}
    >
      <LoaderCircle size={size} color={color} />
    </Animated.View>
  );
}
