import type { ReactElement } from 'react';
import { type AccessibilityActionEvent, StyleSheet, View } from 'react-native';

import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

import { WHEEL_ROW_HEIGHT, WHEEL_ROWS_BESIDE_BAND } from '../constants';
import { useSnapScroll } from '../hooks/useSnapScroll';
import { useVisibleFirst } from '../hooks/useVisibleFirst';

/** Rows have a fixed height, so larger text would be cut off. */
const MAX_FONT_SCALE = 1.3;

type WheelRowProps = { item: string; className: string };

function WheelRow({ item, className }: WheelRowProps): ReactElement {
  return (
    <View style={styles.row} className="items-center justify-center">
      <Text numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE} className={className}>
        {item}
      </Text>
    </View>
  );
}

type WheelProps = {
  /** Read out by screen readers, such as "Year". */
  label: string;
  items: readonly string[];
  /** The item in the band. Changing it turns the wheel. */
  index: number;
  /** See `useSnapScroll`. Don't set state before `isSettled`. */
  onChange: (index: number, isSettled: boolean) => void;
  /** Items after this one are faded, such as the 31st in a short month. */
  lastIndex?: number;
  className?: string;
  bandClassName?: string;
};

/**
 * A column that turns under a band in the middle. The band holds a second, larger copy of the
 * items that moves along, so an item grows exactly where it enters the band.
 */
export function Wheel({
  label,
  items,
  index,
  onChange,
  lastIndex = items.length - 1,
  className,
  bandClassName,
}: WheelProps): ReactElement {
  const { scrollView, offset, scrollProps } = useSnapScroll({
    itemCount: items.length,
    itemSize: WHEEL_ROW_HEIGHT,
    index,
    onChange,
  });
  const { from, to } = useVisibleFirst(items.length, index, WHEEL_ROWS_BESIDE_BAND + 1);
  const rows = items.slice(from, to);
  const space = {
    paddingTop: from * WHEEL_ROW_HEIGHT,
    paddingBottom: (items.length - to) * WHEEL_ROW_HEIGHT,
  };
  const copyStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -offset.get() }] }));

  const handleAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const nextIndex = index + (nativeEvent.actionName === 'increment' ? 1 : -1);
    if (nextIndex >= 0 && nextIndex <= lastIndex) onChange(nextIndex, true);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
      className={className}
      style={styles.wheel}
    >
      <Animated.ScrollView
        ref={scrollView}
        {...scrollProps}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        nestedScrollEnabled
        // The wheel is one control for screen readers. Android would also read out every row.
        importantForAccessibility="no-hide-descendants"
        contentContainerStyle={styles.rows}
      >
        <View style={space}>
          {rows.map((item, rowIndex) => (
            <WheelRow
              key={item}
              item={item}
              className={cn(
                'font-heading text-h3 font-semibold text-foreground-secondary',
                from + rowIndex > lastIndex && 'opacity-disabled',
              )}
            />
          ))}
        </View>
      </Animated.ScrollView>
      {/* Fade the outer rows. */}
      <View
        pointerEvents="none"
        style={styles.row}
        className="absolute inset-x-0 top-0 bg-background/30"
      />
      <View
        pointerEvents="none"
        style={styles.row}
        className="absolute inset-x-0 bottom-0 bg-background/30"
      />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        style={styles.band}
        className={cn('absolute inset-x-0 overflow-hidden bg-primary-subtle', bandClassName)}
      >
        <Animated.View style={[space, copyStyle]}>
          {rows.map((item) => (
            <WheelRow
              key={item}
              item={item}
              className="font-heading text-heading-sm font-semibold"
            />
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wheel: { height: WHEEL_ROW_HEIGHT * (WHEEL_ROWS_BESIDE_BAND * 2 + 1) },
  rows: { paddingVertical: WHEEL_ROW_HEIGHT * WHEEL_ROWS_BESIDE_BAND },
  row: { height: WHEEL_ROW_HEIGHT },
  band: { top: WHEEL_ROW_HEIGHT * WHEEL_ROWS_BESIDE_BAND, height: WHEEL_ROW_HEIGHT },
});
