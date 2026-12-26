import type { ReactElement } from 'react';
import {
  type AccessibilityActionEvent,
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import Animated from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

import { WEIGHT_SCALE } from '../constants';
import { useSnapScroll } from '../hooks/useSnapScroll';
import { useVisibleFirst } from '../hooks/useVisibleFirst';

const MAX_FONT_SCALE = 1.3;
const LINE_WIDTH = 2;
const { min, max, step, middleEvery, labelEvery, toLabel } = WEIGHT_SCALE;
const LINES = Array.from({ length: max - min + 1 }, (_, line) => min + line);

const getLineClass = (value: number): string => {
  if (value % labelEvery === 0) return 'h-11 bg-foreground-secondary';
  return value % middleEvery === 0 ? 'h-7 bg-border-strong' : 'h-4 bg-border-strong';
};

/** Its own component, so the lines aren't drawn again for every value that passes. */
function WeightLines({ from, to }: { from: number; to: number }): ReactElement {
  const lines = LINES.slice(from, to);
  const labels = lines.filter((value) => value % labelEvery === 0);

  return (
    <>
      {lines.map((value) => (
        <View key={value} style={styles.line} className={getLineClass(value)} />
      ))}
      {labels.map((value) => (
        <View
          key={value}
          style={[styles.label, { left: (value - min + 0.5) * step - LABEL_WIDTH / 2 }]}
        >
          <Text
            variant="bodySm"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            className="text-center text-foreground-secondary"
          >
            {toLabel(value)}
          </Text>
        </View>
      ))}
    </>
  );
}

type WeightRulerProps = {
  label: string;
  valueText: string;
  /** In half kilos. `null` leaves the ruler where it is. */
  line: number | null;
  /** The value is being typed, so the ruler follows it, even in the middle of a glide. */
  isTyping: boolean;
  /** A finger starts to move the ruler. */
  onTouch: () => void;
  onChange: (line: number) => void;
};

/** A ruler that moves sideways under a fixed line, from edge to edge of the screen. */
export function WeightRuler({
  label,
  valueText,
  line,
  isTyping,
  onTouch,
  onChange,
}: WeightRulerProps): ReactElement {
  const { width } = useWindowDimensions();
  const { from, to } = useVisibleFirst(
    LINES.length,
    (line ?? min) - min,
    // One label more, because half of it can be seen before its line.
    Math.ceil(width / 2 / step) + labelEvery,
  );
  const { scrollView, scrollProps } = useSnapScroll({
    itemCount: LINES.length,
    itemSize: step,
    isHorizontal: true,
    index: line === null ? null : line - min,
    isLed: isTyping,
    onChange: (index, isSettled) => {
      onChange(min + index);
      if (isSettled) Keyboard.dismiss();
    },
  });

  const handleDragStart = () => {
    onTouch();
    scrollProps.onScrollBeginDrag();
  };

  const handleAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const next = (line ?? min) + (nativeEvent.actionName === 'increment' ? 1 : -1);
    if (next >= min && next <= max) onChange(next);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: valueText }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
      className="-mx-4 pt-3"
    >
      <Animated.ScrollView
        ref={scrollView}
        {...scrollProps}
        horizontal
        onScrollBeginDrag={handleDragStart}
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        importantForAccessibility="no-hide-descendants"
        contentContainerStyle={{ paddingHorizontal: (width - step) / 2 }}
      >
        <View
          style={{ paddingLeft: from * step, paddingRight: (LINES.length - to) * step }}
          className="h-20 flex-row"
        >
          <WeightLines from={from} to={to} />
        </View>
      </Animated.ScrollView>
      <View
        pointerEvents="none"
        className={cn('absolute start-1/2 top-0 -ms-0.5 h-16 w-1 rounded-full bg-primary')}
      />
    </View>
  );
}

const LABEL_WIDTH = 48;

const styles = StyleSheet.create({
  line: { width: LINE_WIDTH, marginHorizontal: (step - LINE_WIDTH) / 2 },
  label: { position: 'absolute', top: 50, width: LABEL_WIDTH },
});
