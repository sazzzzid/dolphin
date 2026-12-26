import { useEffect, useEffectEvent, useRef } from 'react';

import { type ProfileStep, useProfile } from '@/features/profile';

type RefusedStepOptions = {
  /** The open question. `null` on "Check your details" and on the plan. */
  step: ProfileStep | null;
  isFocused: boolean;
  /** Opens the question of an answer that was refused, when no other question is open. */
  onAsk: (refusedStep: ProfileStep) => void;
};

/**
 * Asks a refused answer again, once for each refusal. On another question it waits for "Continue", so
 * it never interrupts someone who is typing. The function that it returns gives the question to open
 * then, or `null`.
 */
export function useRefusedStep({
  step,
  isFocused,
  onAsk,
}: RefusedStepOptions): () => ProfileStep | null {
  const { refused, refusedStep } = useProfile();
  const lastShown = useRef(refusedStep === step ? refused : null);

  const takeRefusedStep = (): ProfileStep | null => {
    if (!refusedStep || lastShown.current === refused) return null;
    lastShown.current = refused;
    return refusedStep === step ? null : refusedStep;
  };

  const ask = useEffectEvent(() => {
    if (step && step !== refusedStep) return;
    const asked = takeRefusedStep();
    if (asked) onAsk(asked);
  });
  useEffect(() => {
    if (!isFocused) return undefined;
    // After this frame, because the page that is open has to be drawn before it can slide away.
    const frame = requestAnimationFrame(() => ask());
    return () => cancelAnimationFrame(frame);
  }, [isFocused, refused, step]);

  return takeRefusedStep;
}
