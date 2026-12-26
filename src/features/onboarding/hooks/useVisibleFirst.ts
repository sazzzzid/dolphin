import { useEffect, useState } from 'react';

import { useReducedMotion } from 'react-native-reanimated';

import { useQuestionFlow } from './useQuestionFlow';

/** After this, the old question is gone, the new one is in place and the answer has landed. */
const PAGE_CHANGE_MS = 1200;

/**
 * For a wheel or a ruler with many lines. Drawing them all takes long enough to stop the page change
 * for a moment, so at first there are only those that can be seen. Returns the first line to draw,
 * and the line after the last one.
 */
export function useVisibleFirst(
  lineCount: number,
  startLine: number,
  visibleBeside: number,
): { from: number; to: number } {
  const { direction } = useQuestionFlow();
  const isMotionReduced = useReducedMotion();
  const [isComplete, setIsComplete] = useState(direction === null || isMotionReduced);
  const [visible] = useState({
    from: Math.max(startLine - visibleBeside, 0),
    to: Math.min(startLine + visibleBeside + 1, lineCount),
  });

  useEffect(() => {
    const timer = setTimeout(() => setIsComplete(true), PAGE_CHANGE_MS);
    return () => clearTimeout(timer);
  }, []);

  return isComplete ? { from: 0, to: lineCount } : visible;
}
