import { type ComponentRef, type RefObject, useEffect, useEffectEvent, useRef } from 'react';
import type { View } from 'react-native';

import { useIsFocused } from 'expo-router';
import type { SharedValue } from 'react-native-reanimated';

import { useMembershipCard } from './useMembershipCard';

type CardPlaceOptions = {
  /** How far the page is scrolled, when the place scrolls along. */
  scrolledBy?: SharedValue<number>;
  /** The page where codes are typed, or already have been sent. */
  showsDraft: boolean;
  /** Not for a page of a flow, where the card goes on to the next page. */
  leavesAtOnce?: boolean;
};

type CardPlaceProps = {
  ref: RefObject<ComponentRef<typeof View> | null>;
  onLayout: () => void;
};

/** Brings the membership card to a view of the open page, and lets it go when the page closes. */
export function useCardPlace({
  scrolledBy,
  showsDraft,
  leavesAtOnce = false,
}: CardPlaceOptions): CardPlaceProps {
  const { host, motion, setShowsDraft } = useMembershipCard();
  const isFocused = useIsFocused();
  const place = useRef<ComponentRef<typeof View>>(null);

  const moveCardHere = () => {
    if (!isFocused || !host.current) return;
    place.current?.measureLayout(host.current, (x, y, width) => {
      const offset = scrolledBy?.get() ?? 0;
      motion.moveTo({ x, y: y + offset, width }, offset);
    });
  };
  const showCard = useEffectEvent(() => {
    setShowsDraft(showsDraft);
    moveCardHere();
  });
  const hideCard = useEffectEvent(() => motion.leave(leavesAtOnce));

  useEffect(() => {
    if (!isFocused) return undefined;
    showCard();
    return () => hideCard();
  }, [isFocused]);

  return { ref: place, onLayout: moveCardHere };
}
