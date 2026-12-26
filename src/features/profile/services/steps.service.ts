import { PROFILE_STEPS, type ProfileStep, STEP_ANSWERS } from '../steps';
import { hasFittingTarget, hasNoAnswers, hasWeightTarget } from './answers.service';

import type { AnswerKey, ProfileAnswers } from '../schemas/answers.schema';
import type { Profile } from '../schemas/profile.schema';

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

const isAnswered = (step: ProfileStep, answers: ProfileAnswers): boolean =>
  // An old target can stop fitting, after a change of the goal or of today's weight.
  step === 'target' ? hasFittingTarget(answers) : answers[STEP_ANSWERS[step][0]] !== undefined;

/** The questions that still need an answer. */
export function getOpenSteps(answers: ProfileAnswers): ProfileStep[] {
  return getSteps(answers).filter((step) => !isAnswered(step, answers));
}

/** The first of them, or `null` when the plan can be made. */
export function getOpenStep(answers: ProfileAnswers): ProfileStep | null {
  return getOpenSteps(answers)[0] ?? null;
}

export function countProgress(answers: ProfileAnswers): { doneCount: number; stepCount: number } {
  const steps = getSteps(answers);
  return {
    doneCount: steps.filter((step) => isAnswered(step, answers)).length,
    stepCount: steps.length,
  };
}

/** The first question that one of these answers belongs to. */
export function findStep(keys: readonly AnswerKey[]): ProfileStep | null {
  return PROFILE_STEPS.find((step) => STEP_ANSWERS[step].some((key) => keys.includes(key))) ?? null;
}

/** Where someone who signs in goes on. */
export type ProfileStart =
  { page: 'home' } | { page: 'gym' } | { page: 'setup'; step: ProfileStep };

export function getProfileStart(
  saved: Profile,
  answers: ProfileAnswers,
  hasUnsaved: boolean,
): ProfileStart {
  // The backend decides, as long as it knows everything.
  if (saved.isComplete && !hasUnsaved) return { page: 'home' };
  if (hasNoAnswers(answers)) return { page: 'gym' };
  const step = getOpenStep(answers);
  return step ? { page: 'setup', step } : { page: 'home' };
}
