import type { ReactElement, ReactNode } from 'react';

import Animated, { useReducedMotion } from 'react-native-reanimated';

import { createBlockEntrance } from '@/shared/theme/motion';

type SlideInProps = {
  /** 0 comes first. */
  order: number;
  /** Off for the first page, which already arrives with the slide of the router. */
  isEnabled: boolean;
  children: ReactNode;
};

/** One part of a page that slides in when the page appears. */
export function SlideIn({ order, isEnabled, children }: SlideInProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  const isSliding = isEnabled && !isMotionReduced;

  return (
    <Animated.View entering={isSliding ? createBlockEntrance(order) : undefined}>
      {children}
    </Animated.View>
  );
}
