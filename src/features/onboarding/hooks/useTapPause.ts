import { useRef } from 'react';

const TAP_PAUSE_MS = 400;

type TapPause = {
  start: () => void;
  isOver: () => boolean;
};

/**
 * Ignores taps for a moment after the page has changed. A second tap on "Continue" must not answer
 * the next question, which may be filled in already.
 */
export function useTapPause(): TapPause {
  const endsAtMs = useRef(0);

  return {
    start: () => {
      endsAtMs.current = Date.now() + TAP_PAUSE_MS;
    },
    isOver: () => Date.now() >= endsAtMs.current,
  };
}
