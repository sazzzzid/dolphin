import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import type { RulerScale } from '../types/ruler.types';

/** Labels are wider than the space between two lines, so larger text would run into the band. */
const MAX_FONT_SCALE = 1.3;
const LABEL_HEIGHT = 32;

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
export function RulerLines({ scale, hiddenLabel, from, to }: RulerLinesProps): ReactElement[] {
  const { t } = useTranslation(['units']);
  const getLineClass = (value: number) => {
    if (value % scale.labelEvery === 0) return 'w-14 bg-muted';
    return value % scale.middleEvery === 0 ? 'w-9 bg-border-strong' : 'w-6 bg-border-strong';
  };

  const getLabel = (value: number) => {
    const label = scale.toLabel(value);
    return scale.labelKey ? t(scale.labelKey, { value: label }) : label;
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
          <RulerLabel text={getLabel(value)} isVisible={value !== hiddenLabel} />
        ) : null}
        <View className={cn('h-0.5', getLineClass(value))} />
      </View>
    );
  });
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    right: 64,
    height: LABEL_HEIGHT,
    justifyContent: 'center',
    transitionProperty: 'opacity',
  },
});
