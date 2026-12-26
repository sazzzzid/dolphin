import { type ReactElement, useState } from 'react';
import { Pressable } from 'react-native';

import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { haptics } from '@/core/haptics';
import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const POP: CSSAnimationProperties = {
  animationName: {
    '0%': { transform: [{ scale: 1 }] },
    '40%': { transform: [{ scale: 1.12 }] },
    '70%': { transform: [{ scale: 0.97 }] },
    '100%': { transform: [{ scale: 1 }] },
  },
  animationDuration: motion.slow,
};

type ChoiceChipProps = { title: string; isSelected: boolean; onPress: () => void };

/** One of many answers that can be picked together. */
export function ChoiceChip({ title, isSelected, onPress }: ChoiceChipProps): ReactElement {
  const focusRing = useFocusRing();
  const isMotionReduced = useReducedMotion();
  const [hasBeenTapped, setHasBeenTapped] = useState(false);
  const isPopping = hasBeenTapped && isSelected && !isMotionReduced;

  const handlePress = () => {
    haptics.tap();
    setHasBeenTapped(true);
    onPress();
  };

  return (
    <Animated.View style={isPopping ? POP : undefined}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={title}
        accessibilityState={{ checked: isSelected }}
        onPress={handlePress}
        {...focusRing}
        className={cn(
          'min-h-12 justify-center rounded-full border border-border-strong px-4 py-2 active:opacity-pressed',
          isSelected && 'border-primary bg-primary',
        )}
      >
        <Text className={cn('font-semibold', isSelected && 'text-primary-foreground')}>
          {title}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
