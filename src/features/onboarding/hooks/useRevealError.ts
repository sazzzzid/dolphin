import { type ComponentRef, type RefObject, useEffect, useRef } from 'react';
import type { ScrollView } from 'react-native';

import type { RefCallBack } from 'react-hook-form';
import { useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/shared/theme';

/**
 * For a step whose field isn't a text box. After every failed "Continue", React Hook Form focuses the
 * field, and here that scrolls to the error at the end of the page. On a small phone it would
 * otherwise be out of view, and the button would seem to do nothing.
 */
export function useRevealError(
  fieldRef: RefCallBack,
): RefObject<ComponentRef<typeof ScrollView> | null> {
  const isMotionReduced = useReducedMotion();
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const focus = () => {
      clearTimeout(timer);
      // Once the error has unfolded, because only then the page has its full length.
      timer = setTimeout(
        () => scrollView.current?.scrollToEnd({ animated: !isMotionReduced }),
        motion.base,
      );
    };
    fieldRef({ focus });
    return () => clearTimeout(timer);
  }, [fieldRef, isMotionReduced]);

  return scrollView;
}
