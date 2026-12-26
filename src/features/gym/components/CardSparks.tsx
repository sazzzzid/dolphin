import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { themes } from '@/shared/theme';

import { CARD_HEIGHT, CARD_WIDTH } from '../constants';

const { primary, foreground } = themes.neon.colors;
const SPARK_COUNT = 22;
const SPARKS = Array.from({ length: SPARK_COUNT }, (_, index) => ({
  angle: (index / SPARK_COUNT) * Math.PI * 2,
  distance: 190 + (index % 3) * 46,
  color: index % 3 === 1 ? foreground : primary,
}));

type SparkProps = (typeof SPARKS)[number] & { burst: SharedValue<number> };

function Spark({ angle, distance, color, burst }: SparkProps): ReactElement {
  const style = useAnimatedStyle(() => {
    const progress = burst.get();
    return {
      // Hidden behind the card until it lands.
      opacity: progress === 0 ? 0 : 1 - progress,
      transform: [
        { translateX: Math.cos(angle) * distance * progress },
        { translateY: Math.sin(angle) * distance * progress },
        { rotate: `${angle + Math.PI / 2}rad` },
        { scale: interpolate(progress, [0, 1], [1, 0.3]) },
      ],
    };
  });

  return <Animated.View style={[styles.spark, { backgroundColor: color }, style]} />;
}

/** Fly out from behind the card in all directions. */
export function CardSparks({ burst }: { burst: SharedValue<number> }): ReactElement[] {
  return SPARKS.map((spark) => <Spark key={spark.angle} {...spark} burst={burst} />);
}

const styles = StyleSheet.create({
  spark: {
    position: 'absolute',
    left: CARD_WIDTH / 2 - 3,
    top: CARD_HEIGHT / 2 - 7,
    width: 6,
    height: 14,
    borderRadius: 3,
  },
});
