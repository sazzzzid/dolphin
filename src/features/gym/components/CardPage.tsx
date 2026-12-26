import {
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
} from 'react';
import { View } from 'react-native';

import { useIsFocused } from 'expo-router';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';
import { useMembershipCard } from '../hooks/useMembershipCard';

type CardPageProps = {
  /** Above the card. */
  header?: ReactNode;
  /** The card is moved and scaled to this place. */
  cardWidth: number;
  /** What the card shows, for screen readers. Left out when `cardFields` already say it. */
  cardLabel?: string;
  /** Lie over the card, such as the fields to type the codes. */
  cardFields?: ReactNode;
  /** Brings what is under the card into view, if it isn't already. Only matters on a small phone. */
  isEndNeeded?: boolean;
  children: ReactNode;
  /** Stays at the bottom and never scrolls. */
  footer: ReactNode;
};

/** A page with a place for the membership card, which is drawn over it by `MembershipCardLayer`. */
export function CardPage({
  header,
  cardWidth,
  cardLabel,
  cardFields,
  isEndNeeded = false,
  children,
  footer,
}: CardPageProps): ReactElement {
  const { host, motion } = useMembershipCard();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const place = useRef<ComponentRef<typeof View>>(null);
  const scrollView = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const scrolledBy = useSharedValue(0);
  const cardScroll = motion.values.scroll;

  const handleScroll = useAnimatedScrollHandler((event) => {
    scrolledBy.set(event.contentOffset.y);
    cardScroll.set(event.contentOffset.y);
  });

  const moveCardHere = () => {
    if (!isFocused || !host.current) return;
    place.current?.measureLayout(host.current, (x, y, width) => {
      const offset = scrolledBy.get();
      motion.moveTo({ x, y: y + offset, width }, offset);
    });
  };
  const showCard = useEffectEvent(moveCardHere);
  const hideCard = useEffectEvent(motion.leave);

  useEffect(() => {
    if (!isFocused) return undefined;
    showCard();
    return () => hideCard();
  }, [isFocused]);

  useEffect(() => {
    if (isEndNeeded) scrollView.current?.scrollToEnd();
  }, [isEndNeeded]);

  return (
    // Not `Screen`: its safe area is added a few frames late, and the button would jump. There is no
    // background either, so the page before stays visible while it slides away.
    <View style={{ paddingTop: insets.top, paddingBottom: insets.bottom }} className="flex-1">
      <Animated.ScrollView
        ref={scrollView}
        onContentSizeChange={() => {
          // An error has unfolded and pushed the button down.
          if (isEndNeeded) scrollView.current?.scrollToEnd();
        }}
        onScroll={handleScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 16 }}
      >
        {header}
        <View
          ref={place}
          collapsable={false}
          onLayout={moveCardHere}
          accessible={cardLabel !== undefined}
          accessibilityRole={cardLabel === undefined ? undefined : 'image'}
          accessibilityLabel={cardLabel}
          style={{ width: cardWidth, height: (cardWidth * CARD_HEIGHT) / CARD_WIDTH }}
          className="self-center"
        >
          {cardFields}
        </View>
        {children}
      </Animated.ScrollView>
      {footer}
    </View>
  );
}
