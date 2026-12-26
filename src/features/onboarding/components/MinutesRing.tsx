import { type ReactElement, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Text } from '@/shared/components/ui';
import { motion, useTheme } from '@/shared/theme';
import { EASE_OUT } from '@/shared/theme/motion';

import { WORKOUT_SCALE } from '../constants';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const SIZE = 264;
const STROKE = 18;
const RADIUS = 116;
const LENGTH = 2 * Math.PI * RADIUS;
/** The round end of the line reaches this much further. */
const CAP = STROKE / 2;
const MAX_FONT_SCALE = 1.1;

/** A ring that fills up with the minutes, like a watch with two hours. */
export function MinutesRing({ minutes }: { minutes: number }): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const { colors } = useTheme();
  const isMotionReduced = useReducedMotion();
  const share = useSharedValue(minutes / WORKOUT_SCALE.max);

  useEffect(() => {
    const next = minutes / WORKOUT_SCALE.max;
    share.set(
      isMotionReduced ? next : withTiming(next, { duration: motion.slow, easing: EASE_OUT }),
    );
  }, [minutes, share, isMotionReduced]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH - Math.max(0, share.get() * LENGTH - (share.get() < 1 ? CAP : 0)),
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.ring}
      className="self-center"
    >
      <Svg width={SIZE} height={SIZE} style={styles.turned}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={colors.surfaceElevated}
          strokeWidth={STROKE}
        />
        <AnimatedCircle
          animatedProps={arcProps}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={colors.primary}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={[LENGTH, LENGTH]}
        />
      </Svg>
      <View style={StyleSheet.absoluteFill} className="items-center justify-center">
        <Text variant="hero" maxFontSizeMultiplier={MAX_FONT_SCALE} style={styles.minutes}>
          {minutes}
        </Text>
        <Text maxFontSizeMultiplier={MAX_FONT_SCALE} className="text-foreground-secondary">
          {t('question.workoutLength.minutesUnit')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE },
  // Starts at 12 o'clock.
  turned: { transform: [{ rotate: '-90deg' }] },
  minutes: { fontVariant: ['tabular-nums'] },
});
