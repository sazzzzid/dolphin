import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

import { CODE_LENGTH } from '../constants';

/** Not `entering`: a digit that misses its entrance would stay invisible. This one is just there. */
const STAMP_IN: CSSAnimationProperties = {
  animationName: {
    '0%': { opacity: 0, transform: [{ scale: 2.1 }] },
    '70%': { opacity: 1, transform: [{ scale: 0.9 }] },
    '100%': { opacity: 1, transform: [{ scale: 1 }] },
  },
  animationDuration: motion.base,
};

const POSITIONS = Array.from({ length: CODE_LENGTH }, (_, position) => position);

type CardCodeProps = {
  label: string;
  /** Already printed on the card, in front of the digits. */
  prefix?: string;
  code: string;
  /** `false` once it can't be changed any more. Then the lines go away. */
  isEditable: boolean;
  isActive: boolean;
  isWrong: boolean;
};

export function CardCode({
  label,
  prefix,
  code,
  isEditable,
  isActive,
  isWrong,
}: CardCodeProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  const getLineClass = (position: number) => {
    if (!isEditable) return 'border-transparent';
    if (isActive && position === code.length) return 'border-primary';
    return isWrong ? 'border-destructive' : 'border-border-strong';
  };

  return (
    <View>
      <Text variant="caption" allowFontScaling={false} className="text-foreground-secondary">
        {label}
      </Text>
      <View className="flex-row items-end gap-1">
        {prefix ? (
          <Text
            allowFontScaling={false}
            style={styles.prefix}
            className="font-heading font-bold text-foreground-secondary"
          >
            {prefix}
          </Text>
        ) : null}
        {POSITIONS.map((position) => (
          <View
            key={position}
            style={styles.slot}
            className={cn('items-center justify-end border-b-2', getLineClass(position))}
          >
            {code[position] ? (
              // The digit is part of the key, so another digit is stamped again.
              <Animated.View key={code[position]} style={isMotionReduced ? undefined : STAMP_IN}>
                <Text
                  allowFontScaling={false}
                  style={styles.digit}
                  className="font-heading font-bold"
                >
                  {code[position]}
                </Text>
              </Animated.View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { width: 26, height: 44 },
  digit: { fontSize: 34, lineHeight: 41 },
  prefix: { fontSize: 26, lineHeight: 42, marginRight: 2 },
});
