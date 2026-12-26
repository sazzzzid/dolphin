import type { ReactElement } from 'react';
import { View, type ViewProps } from 'react-native';

import Animated, { type CSSTransitionProperties, useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/shared/theme';
import { CSS_EASE_OUT } from '@/shared/theme/motion';
import { cn } from '@/shared/utils/cn';

const GROW: CSSTransitionProperties = {
  transitionProperty: 'transform',
  transitionTimingFunction: CSS_EASE_OUT,
};

type ProgressBarProps = Omit<ViewProps, 'children'> & {
  value: number;
  max: number;
  accessibilityLabel: string;
  className?: string;
};

export function ProgressBar({ value, max, className, ...rest }: ProgressBarProps): ReactElement {
  const isMotionReduced = useReducedMotion();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max, now: value }}
      className={cn('h-1.5 overflow-hidden rounded-sm bg-border', className)}
      {...rest}
    >
      {/* Moved in from the left. Changing the width would lay out the page for every frame. */}
      <Animated.View
        style={[
          GROW,
          {
            transform: [{ translateX: `${(value / max - 1) * 100}%` }],
            transitionDuration: isMotionReduced ? 0 : motion.gentle,
          },
        ]}
      >
        <View className="h-full rounded-sm bg-primary" />
      </Animated.View>
    </View>
  );
}
