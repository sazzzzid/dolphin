import { type ReactElement, useEffect } from 'react';
import { Pressable, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const FOLD_STEP_MS = 60;
const DISTANCE_PER_ROW = 30;
const FOLDED_SCALE = 0.3;

/** How long it takes until the last row is in the card. */
export const getFoldMs = (rowCount: number): number =>
  motion.gentle + (rowCount - 1) * FOLD_STEP_MS;

type DetailRowProps = {
  label: string;
  text: string;
  index: number;
  rowCount: number;
  /** The rows fly into the card, which waits in the middle of the page. */
  isFolding: boolean;
  onPress: () => void;
};

/** One answer in "Check your details". */
export function DetailRow({
  label,
  text,
  index,
  rowCount,
  isFolding,
  onPress,
}: DetailRowProps): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const focusRing = useFocusRing();
  const fold = useSharedValue(0);
  const distance = ((rowCount - 1) / 2 - index) * DISTANCE_PER_ROW;

  useEffect(() => {
    if (!isFolding) return;
    const timing = { duration: motion.gentle, easing: Easing.bezier(0.5, 0, 0.8, 0.4) };
    fold.set(withDelay(index * FOLD_STEP_MS, withTiming(1, timing)));
  }, [fold, index, isFolding]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - fold.get(),
    transform: [
      { translateY: distance * fold.get() },
      { scale: 1 - (1 - FOLDED_SCALE) * fold.get() },
    ],
  }));

  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('details.rowLabel', { label, answer: text })}
        accessibilityHint={t('details.rowHint')}
        disabled={isFolding}
        onPress={onPress}
        {...focusRing}
        className="px-4 active:opacity-pressed"
      >
        <View
          className={cn(
            'min-h-12 flex-row flex-wrap items-center justify-between gap-x-3 border-b border-border py-2',
            index === rowCount - 1 && 'border-b-0',
          )}
        >
          <Text variant="bodySm" className="text-foreground-secondary">
            {label}
          </Text>
          <Text numberOfLines={2} className="shrink text-right font-semibold">
            {text}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
