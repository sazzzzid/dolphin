import { type RefObject, useEffect, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type Animated from 'react-native-reanimated';
import {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { WHEEL_ROW_HEIGHT } from '../constants';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

type WheelOptions = {
  itemCount: number;
  /** The item in the band. Changing it turns the wheel. */
  index: number;
  /**
   * Runs with `isSettled` once the wheel stands still, and before that for every item that passes
   * the band. Don't set state for those: that makes the wheel stutter.
   */
  onChange: (index: number, isSettled: boolean) => void;
};

type WheelMotion = {
  scrollView: RefObject<Animated.ScrollView | null>;
  startOffset: { x: number; y: number };
  /** Moves the copy in the band along with the wheel. */
  copyStyle: ReturnType<typeof useAnimatedStyle>;
  onScroll: ReturnType<typeof useAnimatedScrollHandler>;
  onScrollBeginDrag: () => void;
  onScrollEndDrag: (event: ScrollEvent) => void;
  /** Not in the Reanimated handler: Android only sends this event when the prop is set. */
  onMomentumScrollEnd: (event: ScrollEvent) => void;
};

function toIndex(offset: number, itemCount: number): number {
  'worklet';
  return Math.min(Math.max(Math.round(offset / WHEEL_ROW_HEIGHT), 0), itemCount - 1);
}

/** Turns a scroll view into a wheel that stops on an item, and keeps `index` in step with it. */
export function useWheel({ itemCount, index, onChange }: WheelOptions): WheelMotion {
  const isMotionReduced = useReducedMotion();
  const scrollView = useRef<Animated.ScrollView>(null);
  const [startOffset] = useState({ x: 0, y: index * WHEEL_ROW_HEIGHT });
  const offset = useSharedValue(startOffset.y);
  const passedIndex = useSharedValue(index);
  /** Where the wheel is or is heading, to tell its own changes from those that come from outside. */
  const shownIndex = useRef(index);
  /** From the first touch until the wheel stands still again. */
  const isTurning = useRef(false);

  useEffect(() => {
    // Moving a turning wheel would stop it. Once it settles, `index` has the last word.
    if (isTurning.current || shownIndex.current === index) return;
    shownIndex.current = index;
    scrollView.current?.scrollTo({ y: index * WHEEL_ROW_HEIGHT, animated: !isMotionReduced });
  }, [index, isMotionReduced]);

  const reportPassed = (nextIndex: number) => {
    if (!isTurning.current) return;
    shownIndex.current = nextIndex;
    onChange(nextIndex, false);
  };

  const handleTurnStart = () => {
    isTurning.current = true;
  };

  const handleTurnEnd = ({ nativeEvent }: ScrollEvent) => {
    if (!isTurning.current) return;
    isTurning.current = false;
    shownIndex.current = toIndex(nativeEvent.contentOffset.y, itemCount);
    onChange(shownIndex.current, true);
  };

  const handleRelease = (event: ScrollEvent) => {
    const { contentOffset, targetContentOffset } = event.nativeEvent;
    // iOS sends no momentum event when the wheel is let go exactly on an item.
    if (targetContentOffset?.y === contentOffset.y) handleTurnEnd(event);
  };

  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    offset.set(contentOffset.y);
    const nextIndex = toIndex(contentOffset.y, itemCount);
    if (nextIndex === passedIndex.get()) return;
    passedIndex.set(nextIndex);
    scheduleOnRN(reportPassed, nextIndex);
  });
  const copyStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -offset.get() }] }));

  return {
    scrollView,
    startOffset,
    copyStyle,
    onScroll,
    onScrollBeginDrag: handleTurnStart,
    onScrollEndDrag: handleRelease,
    onMomentumScrollEnd: handleTurnEnd,
  };
}
