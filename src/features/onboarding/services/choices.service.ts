import type { HealthAnswer } from '../schemas/profileSetup.schema';

/** Adds an answer, or takes it away again. */
export function toggle<Answer>(answers: readonly Answer[], answer: Answer): Answer[] {
  return answers.includes(answer)
    ? answers.filter((other) => other !== answer)
    : [...answers, answer];
}

const isAlone = (answer: HealthAnswer): boolean => answer === 'none' || answer === 'preferNotToSay';

/** "None" and "Prefer not to say" can't be combined with anything. */
export function toggleHealth(
  answers: readonly HealthAnswer[],
  answer: HealthAnswer,
): HealthAnswer[] {
  if (answers.includes(answer)) return toggle(answers, answer);
  return isAlone(answer) ? [answer] : [...answers.filter((other) => !isAlone(other)), answer];
}
