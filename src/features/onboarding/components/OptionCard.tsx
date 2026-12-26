import type { ReactElement, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Check, type LucideIcon } from 'lucide-react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { motion, useTheme } from '@/shared/theme';

type FadingLayerProps = { isVisible: boolean; children: ReactNode };

/** Lies over its parent, and fades when it comes and goes. */
function FadingLayer({ isVisible, children }: FadingLayerProps): ReactElement {
  const isMotionReduced = useReducedMotion();

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.layer,
        {
          opacity: isVisible ? 1 : 0,
          transitionDuration: isMotionReduced ? 0 : motion.fast,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

type OptionCardProps = {
  icon?: LucideIcon;
  title: string;
  isSelected: boolean;
  onPress: () => void;
};

/** One answer in a list where only one can be picked. */
export function OptionCard({
  icon: Icon,
  title,
  isSelected,
  onPress,
}: OptionCardProps): ReactElement {
  const { colors } = useTheme();
  const focusRing = useFocusRing();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      {...focusRing}
      className="flex-row items-center gap-4 rounded-lg border border-border bg-surface px-4 py-6 active:opacity-pressed"
    >
      <FadingLayer isVisible={isSelected}>
        <View className="absolute -inset-px rounded-lg border-2 border-primary bg-primary-subtle" />
      </FadingLayer>
      {Icon ? (
        <View>
          <Icon size={24} color={colors.foregroundSecondary} />
          <FadingLayer isVisible={isSelected}>
            <Icon size={24} color={colors.primary} />
          </FadingLayer>
        </View>
      ) : null}
      <Text className="flex-1 font-semibold">{title}</Text>
      <View className="size-6 rounded-full border-2 border-border-strong">
        <FadingLayer isVisible={isSelected}>
          <View className="absolute -inset-0.5 items-center justify-center rounded-full bg-primary">
            <Check size={16} color={colors.primaryForeground} />
          </View>
        </FadingLayer>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    transitionProperty: 'opacity',
  },
});
