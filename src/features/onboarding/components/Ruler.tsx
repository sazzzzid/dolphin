import { type ReactElement, useState } from 'react';
import { type AccessibilityActionEvent, Keyboard, StyleSheet, View } from 'react-native';

import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { useSnapScroll } from '../hooks/useSnapScroll';
import { useVisibleFirst } from '../hooks/useVisibleFirst';
import type { RulerScale } from '../types/ruler.types';

/** Taller than the part that shows on a small phone, which then cuts off both ends. */
const RULER_HEIGHT = 384;
/** Labels are wider than the space between two lines, so larger text would run into the band. */
const MAX_FONT_SCALE = 1.3;
const LABEL_HEIGHT = 32;
/** A label this close to the band makes way for it. */
const LABEL_CLEARANCE = 10;

type RulerLabelProps = { text: string; isVisible: boolean };

function RulerLabel({ text, isVisible }: RulerLabelProps): ReactElement {
  const isMotionReduced = useReducedMotion();

  return (
    // Higher than its line. Inside the line, the text would be cut off.
    <Animated.View
      style={[
        styles.label,
        { opacity: isVisible ? 1 : 0, transitionDuration: isMotionReduced ? 0 : motion.fast },
      ]}
    >
      <Text
        variant="bodySm"
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        className="text-foreground-secondary"
      >
        {text}
      </Text>
    </Animated.View>
  );
}

type RulerLinesProps = {
  scale: RulerScale;
  /** The label that the band would strike through. */
  hiddenLabel: number | null;
  /** The first line to draw, and the line after the last one. */
  from: number;
  to: number;
};

/** Its own component, so the lines aren't drawn again for every value that passes. */
function RulerLines({ scale, hiddenLabel, from, to }: RulerLinesProps): ReactElement[] {
  const getLineClass = (value: number) => {
    if (value % scale.labelEvery === 0) return 'w-14 bg-muted';
    return value % scale.middleEvery === 0 ? 'w-9 bg-border-strong' : 'w-6 bg-border-strong';
  };

  return Array.from({ length: to - from }, (_, index) => {
    const value = scale.max - from - index;
    return (
      <View
        key={value}
        style={{ height: scale.step }}
        className="flex-row items-center justify-end"
      >
        {value % scale.labelEvery === 0 ? (
          <RulerLabel text={scale.toLabel(value)} isVisible={value !== hiddenLabel} />
        ) : null}
        <View className={cn('h-0.5', getLineClass(value))} />
      </View>
    );
  });
}

function getHiddenLabel(value: number | null, scale: RulerScale): number | null {
  if (value === null) return null;
  const label = Math.round(value / scale.labelEvery) * scale.labelEvery;
  return Math.abs(label - value) * scale.step <= LABEL_CLEARANCE ? label : null;
}

type RulerProps = {
  /** Read out by screen readers, such as "Height". */
  label: string;
  /** What screen readers say for the value, such as "5 ft 8 in". */
  valueText: string;
  /** Must stay the same while it is on screen. */
  scale: RulerScale;
  /** `null` when there is nothing to point at, and then the ruler stays where it is. */
  value: number | null;
  /** The value is being typed, so the ruler follows it, even in the middle of a glide. */
  isTyping: boolean;
  /** A finger starts to move the ruler. */
  onTouch: () => void;
  onChange: (value: number) => void;
  className?: string;
};

/** A ruler that moves under a fixed line. Larger values are higher up. */
export function Ruler({
  label,
  valueText,
  scale,
  value,
  isTyping,
  onTouch,
  onChange,
  className,
}: RulerProps): ReactElement {
  // While there is no value, it still stands on the last one.
  const [shownValue, setShownValue] = useState(value);
  if (value !== null && value !== shownValue) setShownValue(value);

  const lineCount = scale.max - scale.min + 1;
  const { from, to } = useVisibleFirst(
    lineCount,
    scale.max - (value ?? scale.min),
    Math.ceil(RULER_HEIGHT / 2 / scale.step),
  );
  const { scrollView, scrollProps } = useSnapScroll({
    itemCount: lineCount,
    itemSize: scale.step,
    index: value === null ? null : scale.max - value,
    isLed: isTyping,
    onChange: (line, isSettled) => {
      onChange(scale.max - line);
      // Not when the finger lands: the page would move, and the ruler would slip under the finger.
      if (isSettled) Keyboard.dismiss();
    },
  });

  const handleDragStart = () => {
    onTouch();
    scrollProps.onScrollBeginDrag();
  };

  const handleAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const next = (value ?? scale.min) + (nativeEvent.actionName === 'increment' ? 1 : -1);
    if (next >= scale.min && next <= scale.max) onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: valueText }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
      className={cn('w-28 shrink-0 overflow-hidden', className)}
    >
      <Animated.ScrollView
        ref={scrollView}
        {...scrollProps}
        onScrollBeginDrag={handleDragStart}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        nestedScrollEnabled
        // The ruler is one control for screen readers. Android would also read out every label.
        importantForAccessibility="no-hide-descendants"
        style={styles.ruler}
        contentContainerStyle={{ paddingVertical: (RULER_HEIGHT - scale.step) / 2 }}
      >
        <View
          style={{ paddingTop: from * scale.step, paddingBottom: (lineCount - to) * scale.step }}
        >
          <RulerLines
            scale={scale}
            hiddenLabel={getHiddenLabel(shownValue, scale)}
            from={from}
            to={to}
          />
        </View>
      </Animated.ScrollView>
      <View
        pointerEvents="none"
        className="absolute end-0 top-1/2 -mt-0.5 h-1 w-24 rounded-s-sm bg-primary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    right: 64,
    height: LABEL_HEIGHT,
    justifyContent: 'center',
    transitionProperty: 'opacity',
  },
  ruler: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: RULER_HEIGHT,
    marginTop: -RULER_HEIGHT / 2,
  },
});
