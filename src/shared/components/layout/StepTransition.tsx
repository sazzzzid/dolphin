import { type ReactElement, type ReactNode, useState } from 'react';
import { StyleSheet } from 'react-native';

import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { motion } from '@/shared/theme';

type StepTransitionProps = {
  /** Names the step that is showing. A new name fades the old step out, then the new one in. */
  step: string;
  children: ReactNode;
};

/** Fades between the full-page steps of one screen, such as a form and "Check your email". */
export function StepTransition({ step, children }: StepTransitionProps): ReactElement {
  // The first step arrives with the page's own animation, and must not fade on top of that.
  const [firstStep] = useState(step);
  const [hasChanged, setHasChanged] = useState(false);
  if (step !== firstStep && !hasChanged) setHasChanged(true);

  return (
    <Animated.View
      key={step}
      entering={hasChanged ? FadeIn.delay(motion.fast).duration(motion.fast) : undefined}
      exiting={FadeOut.duration(motion.fast)}
      style={styles.step}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1 },
});
