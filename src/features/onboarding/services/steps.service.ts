import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { PROFILE_STEPS, type ProfileStep, STEP_ANSWER } from '../steps';

/** Only these two goals change the weight, so only they have a target. */
export function hasWeightTarget({ goal }: ProfileAnswers): boolean {
  return goal === 'loseFat' || goal === 'buildMuscle';
}

/** The questions that this person gets. */
export function getSteps(answers: ProfileAnswers): ProfileStep[] {
  return PROFILE_STEPS.filter((step) => step !== 'target' || hasWeightTarget(answers));
}

/** `null` after the last question. */
export function getStepAfter(step: ProfileStep, answers: ProfileAnswers): ProfileStep | null {
  const next = PROFILE_STEPS[PROFILE_STEPS.indexOf(step) + 1];
  if (!next) return null;
  return getSteps(answers).includes(next) ? next : getStepAfter(next, answers);
}

/** `null` before the first question. */
export function getStepBefore(step: ProfileStep, answers: ProfileAnswers): ProfileStep | null {
  const previous = PROFILE_STEPS[PROFILE_STEPS.indexOf(step) - 1];
  if (!previous) return null;
  return getSteps(answers).includes(previous) ? previous : getStepBefore(previous, answers);
}

export function countProgress(answers: ProfileAnswers): { doneCount: number; stepCount: number } {
  const steps = getSteps(answers);
  const done = steps.filter((step) => answers[STEP_ANSWER[step]] !== undefined);
  return { doneCount: done.length, stepCount: steps.length };
}

/** "Maya" from "Maya Rao". */
export function getFirstName(name: string | undefined): string | null {
  return name?.trim().split(/\s+/)[0] || null;
}
