import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { type CSSAnimationProperties } from 'react-native-reanimated';

import { Text } from '@/shared/components/ui';
import { motion } from '@/shared/theme';
import { cn } from '@/shared/utils/cn';

const STAMP_ON: CSSAnimationProperties = {
  animationName: {
    '0%': { opacity: 0, transform: [{ scale: 3.4 }, { rotate: '14deg' }] },
    '70%': { opacity: 1, transform: [{ scale: 0.9 }, { rotate: '-9deg' }] },
    '100%': { opacity: 1, transform: [{ scale: 1 }, { rotate: '-7deg' }] },
  },
  animationDuration: motion.slow,
};

type CardTagProps = {
  title: string;
  isMember: boolean;
  /** Comes down like a stamp. Otherwise it is just there. */
  isStamped: boolean;
};

/** The word in the corner that says how far the request is. */
export function CardTag({ title, isMember, isStamped }: CardTagProps): ReactElement {
  return (
    <Animated.View
      key={title}
      style={[styles.tag, isMember && styles.tilted, isStamped && STAMP_ON]}
    >
      <View className={cn('rounded-sm px-2.5 py-1', isMember && 'bg-primary')}>
        <Text
          allowFontScaling={false}
          style={styles.title}
          className={cn(
            'font-heading font-bold text-foreground-secondary',
            isMember && 'text-primary-foreground',
          )}
        >
          {title}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tag: { position: 'absolute', right: 16, top: 16 },
  tilted: { transform: [{ scale: 1 }, { rotate: '-7deg' }] },
  title: { fontSize: 20, lineHeight: 24 },
});
