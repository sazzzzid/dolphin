import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { BLOCK_ENTRANCE, EASE_OUT, type PageDirection } from '@/shared/theme/motion';

type SlideInProps = {
  /** 0 comes first. */
  order: number;
  /** `null` for the first page, which already arrives with the slide of the router. */
  direction: PageDirection | null;
  /** Takes all the height that is left. */
  isFilling?: boolean;
  children: ReactNode;
};

/**
 * One part of a page that slides in when the page appears. Not with `entering`, where a part that
 * misses its entrance stays invisible, and not with a CSS animation, which shows it for one frame
 * before it starts.
 */
export function SlideIn({
  order,
  direction,
  isFilling = false,
  children,
}: SlideInProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  // Decided once, because later on the page goes the other way.
  const [startX] = useState(() => {
    if (!direction || isMotionReduced) return 0;
    return direction === 'forward' ? BLOCK_ENTRANCE.distance : -BLOCK_ENTRANCE.distance;
  });
  const progress = useSharedValue(startX === 0 ? 1 : 0);

  useEffect(() => {
    if (startX === 0) return;
    const timing = { duration: BLOCK_ENTRANCE.durationMs, easing: EASE_OUT };
    progress.set(withDelay(BLOCK_ENTRANCE.getDelayMs(order), withTiming(1, timing)));
  }, [order, progress, startX]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateX: startX * (1 - progress.get()) }],
  }));

  return <Animated.View style={[isFilling && styles.filling, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  filling: { flexGrow: 1 },
});
