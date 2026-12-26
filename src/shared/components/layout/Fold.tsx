import { type ReactElement, type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, { useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/shared/theme';

type FoldProps = {
  isOpen: boolean;
  /** May be `null` while closed. The last content then stays until it has folded away. */
  children: ReactNode;
};

type Kept = { content: ReactNode; isGone: boolean; openings: number };

/** Holds on to content that its parent has already dropped, so it doesn't vanish before it closes. */
function useKeptContent(children: ReactNode): Kept {
  const [kept, setKept] = useState<Kept>({ content: children, isGone: !children, openings: 0 });

  if (children && (kept.isGone || children !== kept.content)) {
    const openings = kept.openings + (kept.isGone ? 1 : 0);
    setKept({ content: children, isGone: false, openings });
  } else if (!children && !kept.isGone) {
    setKept({ ...kept, isGone: true });
  }

  return kept;
}

/**
 * Opens and closes without a jump: what is below moves along with it. Any space around the content
 * belongs inside, as padding, so it folds away too.
 */
export function Fold({ isOpen, children }: FoldProps): ReactElement {
  const isMotionReduced = useReducedMotion();
  const [height, setHeight] = useState<number>();
  const { content, openings } = useKeptContent(children);
  const isMeasured = height !== undefined;

  return (
    <Animated.View
      accessibilityElementsHidden={!isOpen}
      importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.fold,
        {
          // Until it has been measured once, it takes the space it needs.
          height: isOpen ? height : 0,
          opacity: isOpen ? 1 : 0,
          transitionDuration: isMotionReduced ? 0 : motion.base,
        },
      ]}
    >
      <View
        // New content starts over, so a message that comes back is read out again.
        key={openings}
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        style={isMeasured ? styles.measured : undefined}
      >
        {content}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fold: {
    overflow: 'hidden',
    transitionProperty: ['height', 'opacity'],
    transitionTimingFunction: 'ease-out',
  },
  // Keeps its own height while the fold around it changes.
  measured: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
