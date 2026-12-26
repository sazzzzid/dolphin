import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Check } from 'lucide-react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { useTheme } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const PULSE: CSSAnimationProperties = {
  animationName: { from: { transform: [{ scale: 1 }] }, to: { transform: [{ scale: 0.4 }] } },
  animationDuration: '1.2s',
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
  animationTimingFunction: 'ease-in-out',
};

const STEPS = [
  { title: 'Request sent', state: 'done' },
  { title: 'Your gym is checking', state: 'now' },
  { title: 'Approved', state: 'next' },
] as const;

const STATE_NAME = { done: 'done', now: 'in progress', next: 'not yet' } as const;

/** How far a sent request is. */
export function JoinSteps(): ReactElement {
  const { colors } = useTheme();
  const isMotionReduced = useReducedMotion();

  return (
    <View>
      {STEPS.map(({ title, state }, index) => (
        <View
          key={title}
          accessible
          accessibilityLabel={`${title}: ${STATE_NAME[state]}`}
          className="min-h-12 flex-row items-center gap-3.5"
        >
          {index > 0 ? (
            <View className="absolute bottom-1/2 start-3 mb-3 h-6 w-0.5 bg-border-strong" />
          ) : null}
          <View
            className={cn(
              'size-6 items-center justify-center rounded-full border-2 border-border-strong bg-background',
              state !== 'next' && 'border-primary',
              state === 'done' && 'bg-primary',
            )}
          >
            {state === 'done' ? <Check size={16} color={colors.primaryForeground} /> : null}
            {state === 'now' ? (
              <Animated.View style={isMotionReduced ? undefined : PULSE}>
                <View className="size-2.5 rounded-full bg-primary" />
              </Animated.View>
            ) : null}
          </View>
          <Text
            className={cn(
              'shrink',
              state === 'now' && 'font-semibold',
              state === 'next' && 'text-foreground-secondary',
            )}
          >
            {title}
          </Text>
        </View>
      ))}
    </View>
  );
}
