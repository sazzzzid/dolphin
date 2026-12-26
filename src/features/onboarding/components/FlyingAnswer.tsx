import { type ReactElement, useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { type CSSAnimationProperties, cubicBezier } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { motion } from '@/shared/theme';

type FlyingAnswerProps = {
  label: string;
  /** Where it goes from its start, in the middle above the button. */
  target: { x: number; y: number };
  onArrive: () => void;
};

/** The answer that flies from the button into the membership card. */
export function FlyingAnswer({ label, target, onArrive }: FlyingAnswerProps): ReactElement {
  const arrive = useEffectEvent(onArrive);
  const [flight] = useState<CSSAnimationProperties>(() => ({
    animationName: {
      '0%': { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
      '25%': { opacity: 1, transform: [{ translateX: 20 }, { translateY: -90 }, { scale: 1.12 }] },
      '100%': {
        opacity: 0.6,
        transform: [{ translateX: target.x }, { translateY: target.y }, { scale: 0.2 }],
      },
    },
    animationDuration: motion.long,
    animationTimingFunction: cubicBezier(0.45, 0, 0.35, 1),
    animationFillMode: 'forwards',
  }));

  useEffect(() => {
    const timer = setTimeout(() => arrive(), motion.long);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.start}
    >
      <Animated.View style={flight}>
        <View className="rounded-full bg-primary px-4 py-2">
          <Text variant="label" numberOfLines={1} className="text-primary-foreground">
            {label}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  start: { position: 'absolute', left: 16, right: 16, bottom: 84, alignItems: 'center' },
});
