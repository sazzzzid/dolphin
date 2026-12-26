import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { CARD_COLORS } from '../constants';

/** A light that sweeps over the card. At 0 and at 1 it is outside of the card. */
export function CardShine({ progress }: { progress: SharedValue<number> }): ReactElement {
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.get(), [0, 1], [-200, 420]) },
      { skewX: '-18deg' },
    ],
  }));

  return <Animated.View style={[styles.shine, style]} />;
}

const styles = StyleSheet.create({
  shine: {
    position: 'absolute',
    left: 0,
    top: '-20%',
    bottom: '-20%',
    width: 110,
    backgroundImage: CARD_COLORS.shine,
  },
});
