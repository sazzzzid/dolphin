import { type ReactElement, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  type CSSTransitionProperties,
  cubicBezier,
  useReducedMotion,
} from 'react-native-reanimated';

import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const WIDTH = 361;
const HEIGHT = 170;
const PLATE_HEIGHTS = [150, 138, 122, 104, 86, 68, 52];
const PLATE_WIDTH = 11;
const PLATE_GAP = 3;
/** Where the first plate is, counted from the side of the bar. */
const FIRST_PLATE_X = 112;
const PLATE_STEP_MS = 70;

const DROP: CSSTransitionProperties = {
  transitionProperty: ['transform', 'opacity'],
  transitionDuration: motion.gentle,
  // Goes a little too far, and settles.
  transitionTimingFunction: cubicBezier(0.3, 1.3, 0.5, 1),
};

const getPlateClass = (index: number): string => {
  if (index === 0) return 'bg-primary';
  return index % 2 === 1 ? 'bg-border-strong' : 'bg-muted';
};

type PlateProps = { index: number; side: 'left' | 'right'; isOn: boolean };

function Plate({ index, side, isOn }: PlateProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  const height = PLATE_HEIGHTS[index] ?? 0;

  return (
    <Animated.View
      style={[
        styles.plate,
        isMotionReduced ? undefined : DROP,
        {
          height,
          top: (HEIGHT - height) / 2,
          [side]: FIRST_PLATE_X - index * (PLATE_WIDTH + PLATE_GAP),
          opacity: isOn ? 1 : 0,
          transform: [{ translateY: isOn ? 0 : -60 }],
          transitionDelay: isOn ? index * PLATE_STEP_MS : 0,
        },
      ]}
    >
      <View className={cn('flex-1 rounded-sm', getPlateClass(index))} />
    </Animated.View>
  );
}

/** A bar with one plate on each side for every training day. */
export function Barbell({ plateCount }: { plateCount: number }): ReactElement {
  const isMotionReduced = useReducedMotion();
  const [hasArrived, setHasArrived] = useState(isMotionReduced);
  const [width, setWidth] = useState(WIDTH);
  const shownCount = hasArrived ? plateCount : 0;
  const scale = width / WIDTH;

  useEffect(() => {
    // The bar arrives first, and then the plates.
    const timer = setTimeout(() => setHasArrived(true), motion.gentle);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={{ height: HEIGHT * scale }}
    >
      <View style={[styles.bar, { transform: [{ scale }] }]}>
        <View style={styles.rod} className="rounded-full bg-foreground-secondary" />
        {PLATE_HEIGHTS.map((height, index) => (
          <View key={height} style={StyleSheet.absoluteFill}>
            <Plate index={index} side="left" isOn={index < shownCount} />
            <Plate index={index} side="right" isOn={index < shownCount} />
          </View>
        ))}
        <View style={[styles.collar, styles.leftCollar]} className="rounded-sm bg-foreground" />
        <View style={[styles.collar, styles.rightCollar]} className="rounded-sm bg-foreground" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: WIDTH, height: HEIGHT, transformOrigin: 'top left' },
  rod: { position: 'absolute', left: 4, right: 4, top: HEIGHT / 2 - 5, height: 10 },
  plate: { position: 'absolute', width: PLATE_WIDTH },
  collar: { position: 'absolute', top: HEIGHT / 2 - 11, width: 8, height: 22 },
  leftCollar: { left: 126 },
  rightCollar: { right: 126 },
});
