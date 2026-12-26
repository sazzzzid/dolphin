import { type RefObject, useEffect, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type Animated from 'react-native-reanimated';
import {
  type SharedValue,
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

type SnapScrollOptions = {
  itemCount: number;
  /** The height of one item. */
  itemSize: number;
  /** The item in the middle. Changing it scrolls there. `null` leaves the scroll view alone. */
  index: number | null;
  /** While true, `index` always wins, even in the middle of a glide. For a value that is typed. */
  isLed?: boolean;
  /**
   * Runs for every item that passes the middle, and with `isSettled` once it stands still. Don't
   * set state for the passing ones while something moves along with `offset`: that stutters.
   */
  onChange: (index: number, isSettled: boolean) => void;
};

type SnapScroll = {
  scrollView: RefObject<Animated.ScrollView | null>;
  /** How far it has scrolled, for something that moves along. */
  offset: SharedValue<number>;
  /** Everything the scroll view needs. */
  scrollProps: {
    contentOffset: { x: number; y: number };
    /** Not `snapToInterval`: Android cuts that to whole pixels, which adds up over many items. */
    snapToOffsets: number[];
    onScroll: ReturnType<typeof useAnimatedScrollHandler>;
    onScrollBeginDrag: () => void;
    onScrollEndDrag: (event: ScrollEvent) => void;
    /** Not in the Reanimated handler: Android only sends this event when the prop is set. */
    onMomentumScrollEnd: (event: ScrollEvent) => void;
  };
};

function toIndex(offset: number, itemSize: number, itemCount: number): number {
  'worklet';
  return Math.min(Math.max(Math.round(offset / itemSize), 0), itemCount - 1);
}

/** Makes a scroll view stop on an item, and keeps `index` in step with it. */
export function useSnapScroll({
  itemCount,
  itemSize,
  index,
  isLed = false,
  onChange,
}: SnapScrollOptions): SnapScroll {
  const isMotionReduced = useReducedMotion();
  const scrollView = useRef<Animated.ScrollView>(null);
  const [startIndex] = useState(index ?? Math.floor(itemCount / 2));
  const [contentOffset] = useState({ x: 0, y: startIndex * itemSize });
  const offset = useSharedValue(contentOffset.y);
  const passedIndex = useSharedValue(startIndex);
  /** Where it is or is heading, to tell its own changes from those that come from outside. */
  const shownIndex = useRef(startIndex);
  /** From the first touch until it stands still again. */
  const isMoving = useRef(false);

  useEffect(() => {
    // This would stop a scroll that is still going. Once it settles, `index` has the last word.
    if (index === null || (isMoving.current && !isLed)) return;
    if (!isMoving.current && shownIndex.current === index) return;
    // From here on, what is left of an old glide no longer counts.
    isMoving.current = false;
    shownIndex.current = index;
    scrollView.current?.scrollTo({ y: index * itemSize, animated: !isMotionReduced });
  }, [index, isLed, itemSize, isMotionReduced]);

  const reportPassed = (nextIndex: number) => {
    if (!isMoving.current) return;
    shownIndex.current = nextIndex;
    onChange(nextIndex, false);
  };

  const handleStart = () => {
    isMoving.current = true;
  };

  const handleEnd = ({ nativeEvent }: ScrollEvent) => {
    if (!isMoving.current) return;
    isMoving.current = false;
    shownIndex.current = toIndex(nativeEvent.contentOffset.y, itemSize, itemCount);
    onChange(shownIndex.current, true);
  };

  const handleRelease = (event: ScrollEvent) => {
    const { contentOffset: end, targetContentOffset } = event.nativeEvent;
    // iOS sends no momentum event when it is let go exactly on an item.
    if (targetContentOffset?.y === end.y) handleEnd(event);
  };

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
    const nextIndex = toIndex(event.contentOffset.y, itemSize, itemCount);
    if (nextIndex === passedIndex.get()) return;
    passedIndex.set(nextIndex);
    scheduleOnRN(reportPassed, nextIndex);
  });

  const snapToOffsets = Array.from({ length: itemCount }, (_, item) => item * itemSize);

  return {
    scrollView,
    offset,
    scrollProps: {
      contentOffset,
      snapToOffsets,
      onScroll,
      onScrollBeginDrag: handleStart,
      onScrollEndDrag: handleRelease,
      onMomentumScrollEnd: handleEnd,
    },
  };
}
