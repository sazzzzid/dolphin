import { type ReactElement, type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { haptics } from '@/core/haptics';
import { Text } from '@/shared/components/ui';
import { useFocusRing } from '@/shared/hooks';
import { motion, useTheme } from '@/shared/theme';

import { ICON_MOVES } from '../iconMoves';
import type { Option } from './OptionList';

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
          transitionDuration: isMotionReduced ? 0 : motion.base,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

type OptionCardProps = Option & {
  isSelected: boolean;
  onPress: () => void;
};

/** One answer in a list where only one can be picked. */
export function OptionCard({
  icon: Icon,
  titleKey,
  descriptionKey,
  move,
  isSelected,
  onPress,
}: OptionCardProps): ReactElement {
  const { t } = useTranslation(['onboarding']);
  const title = t(titleKey);
  const description = descriptionKey && t(descriptionKey);
  const { colors } = useTheme();
  const focusRing = useFocusRing();
  const isMotionReduced = useReducedMotion();
  /** Part of the key, so the icon moves again with every tap. */
  const [tapCount, setTapCount] = useState(0);
  const isMoving = move && tapCount > 0 && !isMotionReduced;

  const handlePress = () => {
    haptics.tap();
    setTapCount((count) => count + 1);
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={description ? t('optionLabel', { title, description }) : title}
      accessibilityState={{ checked: isSelected }}
      onPress={handlePress}
      {...focusRing}
      style={[styles.card, focusRing.style]}
      className="flex-row items-center gap-3.5 rounded-lg border border-border bg-surface px-4 py-3 active:opacity-pressed"
    >
      <FadingLayer isVisible={isSelected}>
        <View className="absolute -inset-px rounded-lg border border-primary bg-primary-subtle" />
      </FadingLayer>
      {Icon ? (
        <View className="size-11 items-center justify-center overflow-hidden rounded-md bg-surface-elevated">
          <FadingLayer isVisible={isSelected}>
            <View className="flex-1 bg-primary" />
          </FadingLayer>
          <Animated.View key={tapCount} style={isMoving ? ICON_MOVES[move] : undefined}>
            <Icon size={24} color={isSelected ? colors.primaryForeground : colors.foreground} />
          </Animated.View>
        </View>
      ) : null}
      <View className="flex-1">
        <Text variant="h3" accessibilityRole="none">
          {title}
        </Text>
        {description ? (
          <Text variant="bodySm" className="text-foreground-secondary">
            {description}
          </Text>
        ) : null}
      </View>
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
  card: { minHeight: 70 },
  layer: {
    ...StyleSheet.absoluteFill,
    transitionProperty: 'opacity',
  },
});
