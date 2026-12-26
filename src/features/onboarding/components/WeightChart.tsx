import { type ReactElement, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Text } from '@/shared/components/ui';
import { motion, useTheme } from '@/shared/theme';
import { useFormatters } from '@/features/preferences';

import { formatKilos, type WeightPlan } from '../services/weight.service';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const WIDTH = 361;
const HEIGHT = 176;
const HIGH_Y = 40;
const LOW_Y = 106;
const START_X = 16;
const GROUND_Y = 146;
const FIRST_END_X = 120;
const LONGEST_WAY = 210;
const PX_PER_WEEK = 7;
/** Longer than any line in the chart can be. */
const DASH = 480;
const DRAW_MS = 1500;
const MAX_FONT_SCALE = 1.2;

/** From the drawing's own size to percent, so the texts stay with the line on every phone. */
const left = (x: number) => `${(x / WIDTH) * 100}%` as const;

type WeightChartProps = { weightKg: number; targetWeightKg: number; plan: WeightPlan };

/** A line from today's weight to the target. The longer it takes, the longer the line. */
export function WeightChart({ weightKg, targetWeightKg, plan }: WeightChartProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const { shortDate } = useFormatters();
  const { colors } = useTheme();
  const isMotionReduced = useReducedMotion();
  const drawn = useSharedValue(isMotionReduced ? 1 : 0);

  useEffect(() => {
    if (isMotionReduced) return;
    const draw = { duration: DRAW_MS, easing: Easing.inOut(Easing.ease) };
    drawn.set(withDelay(motion.gentle, withTiming(1, draw)));
  }, [drawn, isMotionReduced]);

  const isLoss = plan.changeKg <= 0;
  const startY = isLoss ? HIGH_Y : LOW_Y;
  const endY = isLoss ? LOW_Y : HIGH_Y;
  const endX = FIRST_END_X + Math.min(LONGEST_WAY, plan.weeks * PX_PER_WEEK);
  const way = endX - START_X;
  const curve = `M${START_X} ${startY}C${START_X + way * 0.45} ${startY} ${START_X + way * 0.5} ${endY} ${endX} ${endY}`;

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: DASH * (1 - drawn.get()) }));
  const endStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, drawn.get() * 5 - 4) }));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('question.target.chartLabel', {
        weight: formatKilos(weightKg, t),
        target: formatKilos(targetWeightKg, t),
        date: shortDate(plan.date),
      })}
      style={styles.chart}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Line
          x1={START_X}
          y1={GROUND_Y}
          x2={WIDTH - START_X}
          y2={GROUND_Y}
          stroke={colors.border}
          strokeWidth={2}
        />
        <AnimatedPath
          animatedProps={lineProps}
          d={curve}
          fill="none"
          stroke={colors.primary}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={[DASH, DASH]}
        />
        <Circle cx={START_X} cy={startY} r={8} fill={colors.foreground} />
      </Svg>
      <Text
        variant="h3"
        accessibilityRole="none"
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[
          styles.text,
          { left: left(START_X + 12), top: top(isLoss ? startY - 34 : startY + 8) },
        ]}
      >
        {formatKilos(weightKg, t)}
      </Text>
      <Animated.View style={[styles.end, { left: left(endX), top: top(endY) }, endStyle]}>
        <View className="size-5 rounded-full border-4 border-background bg-primary" />
        <Text
          variant="h3"
          accessibilityRole="none"
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[styles.target, isLoss ? styles.below : styles.above]}
          className="font-bold text-primary"
        >
          {formatKilos(targetWeightKg, t)}
        </Text>
      </Animated.View>
      <Text
        variant="bodySm"
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[styles.text, { left: left(START_X), top: top(GROUND_Y + 6) }]}
        className="text-foreground-secondary"
      >
        {t('question.target.today')}
      </Text>
      <View style={[styles.date, { left: left(endX), top: top(GROUND_Y + 6) }]}>
        <Text
          variant="bodySm"
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          className="text-center text-foreground-secondary"
        >
          {shortDate(plan.date)}
        </Text>
      </View>
    </View>
  );
}

function top(y: number): `${number}%` {
  return `${(y / HEIGHT) * 100}%`;
}

const DATE_WIDTH = 110;

const styles = StyleSheet.create({
  chart: { width: '100%', aspectRatio: WIDTH / HEIGHT },
  text: { position: 'absolute' },
  end: { position: 'absolute', marginLeft: -10, marginTop: -10, width: 20, alignItems: 'center' },
  target: { position: 'absolute', width: 90, textAlign: 'center' },
  // On the side where the line isn't.
  above: { bottom: 20 },
  below: { top: 18 },
  date: { position: 'absolute', width: DATE_WIDTH, marginLeft: -DATE_WIDTH / 2 },
});
