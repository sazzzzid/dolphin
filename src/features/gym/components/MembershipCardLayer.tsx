import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';
import { useMembershipCard } from '../hooks/useMembershipCard';
import { CardBack } from './CardBack';
import { CardFront } from './CardFront';
import { CardSparks } from './CardSparks';

const FLIGHT_STEPS = [0, 0.3, 1];
/** How strongly the card tilts in depth. A smaller number is stronger. */
const PERSPECTIVE = 1100;
/** How much a pulse adds. The large card already fills the width of the screen. */
const SMALL_PULSE = 0.35;
const LARGE_PULSE = 0.04;
const SMALL_UNTIL_SCALE = 0.5;

/**
 * Draws the card over the pages, at the place that the open page keeps free (`CardPage`). It is only
 * a picture: touches go through to the page, which also has the texts for screen readers.
 */
export function MembershipCardLayer(): ReactElement {
  const { motion } = useMembershipCard();
  const { opacity, x, y, scale, scroll, flight, shake, float, spin, thud, pulse } = motion.values;

  const placeStyle = useAnimatedStyle(() => {
    const top = y.get() - scroll.get();
    const progress = flight.get();
    const offTheTop = -top - CARD_HEIGHT * 1.6;
    return {
      opacity: opacity.get(),
      transform: [
        { translateX: x.get() + interpolate(progress, FLIGHT_STEPS, [0, -6, 88]) },
        { translateY: top + interpolate(progress, FLIGHT_STEPS, [0, 24, offTheTop]) },
        { scale: scale.get() * interpolate(progress, FLIGHT_STEPS, [1, 1.03, 0.6]) },
        { rotate: `${interpolate(progress, FLIGHT_STEPS, [0, 2, -14])}deg` },
      ],
    };
  });

  // Each side turns by itself, and hides while it faces away. Android ignores the turn of a parent.
  const frontStyle = useAnimatedStyle(() => {
    const turn = spin.get() - 9 * float.get();
    return {
      opacity: Math.cos((turn * Math.PI) / 180) > 0 ? 1 : 0,
      transform: [
        { perspective: PERSPECTIVE },
        { translateX: shake.get() },
        {
          scale: 1 + (scale.get() < SMALL_UNTIL_SCALE ? SMALL_PULSE : LARGE_PULSE) * pulse.get(),
        },
        { translateY: 7 * thud.get() - 9 * float.get() },
        { rotateX: `${7 * float.get() - 6 * thud.get()}deg` },
        { rotateY: `${turn}deg` },
      ],
    };
  });
  const backStyle = useAnimatedStyle(() => ({
    opacity: Math.cos((spin.get() * Math.PI) / 180) > 0 ? 0 : 1,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${spin.get() + 180}deg` }],
  }));

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.card, placeStyle]}>
        {motion.isCelebrating ? <CardSparks burst={motion.values.burst} /> : null}
        <Animated.View style={[StyleSheet.absoluteFill, backStyle]}>
          <CardBack />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>
          <CardFront />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    transformOrigin: 'top left',
  },
});
