import { type ReactElement, useState } from 'react';
import { type AccessibilityActionEvent, StyleSheet, View } from 'react-native';

import {
  GestureDetector,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '@/core/haptics';
import { motion } from '@/shared/theme';

const THUMB_SIZE = 30;

type StepSliderProps = {
  label: string;
  /** What screen readers say for the value, such as "60 minutes". */
  valueText: string;
  scale: { min: number; max: number; step: number };
  value: number;
  onChange: (value: number) => void;
};

/** A slider that jumps from step to step. */
export function StepSlider({
  label,
  valueText,
  scale: { min, max, step },
  value,
  onChange,
}: StepSliderProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const length = Math.max(width - THUMB_SIZE, 1);
  const position = ((value - min) / (max - min)) * length;

  const change = (next: number) => {
    const allowed = Math.min(Math.max(next, min), max);
    if (allowed === value) return;
    haptics.tick();
    onChange(allowed);
  };
  const changeTo = (touchX: number) => {
    const ratio = (touchX - THUMB_SIZE / 2) / length;
    change(min + Math.round((ratio * (max - min)) / step) * step);
  };

  const pan = usePanGesture({
    // Up and down still scrolls the page.
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onUpdate: (event) => {
      'worklet';
      scheduleOnRN(changeTo, event.x);
    },
  });
  const tap = useTapGesture({
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(changeTo, event.x);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  const handleAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) =>
    change(value + (nativeEvent.actionName === 'increment' ? step : -step));

  const glide = { transitionDuration: isMotionReduced ? 0 : motion.fast };

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={handleAccessibilityAction}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        className="h-12 justify-center"
      >
        <View className="h-2 overflow-hidden rounded-full bg-surface-elevated">
          <Animated.View
            style={[
              styles.fill,
              glide,
              { transform: [{ translateX: position + THUMB_SIZE / 2 - width }] },
            ]}
          >
            <View className="flex-1 bg-primary" />
          </Animated.View>
        </View>
        <Animated.View style={[styles.thumb, glide, { transform: [{ translateX: position }] }]}>
          <View className="flex-1 rounded-full border-4 border-primary bg-foreground" />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, transitionProperty: 'transform' },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    transitionProperty: 'transform',
  },
});
