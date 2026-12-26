import { ANSWER_KEYS, type AnswerKey, type ProfileAnswers } from '../schemas/answers.schema';

/** The backend rounds a height to two decimals: 5 ft 6 in is 167.64000000000001 here. */
const ROUNDING = 0.005;

type AnswerValue = ProfileAnswers[AnswerKey];

export function isSameAnswer(one: AnswerValue, other: AnswerValue): boolean {
  if (Array.isArray(one) && Array.isArray(other)) {
    // The order of what was picked means nothing.
    return one.length === other.length && one.every((item) => other.some((each) => each === item));
  }
  if (typeof one === 'number' && typeof other === 'number') {
    return Math.abs(one - other) < ROUNDING;
  }
  return one === other;
}

/** The names of the answers that are given. */
export const listAnswered = (answers: ProfileAnswers): AnswerKey[] =>
  ANSWER_KEYS.filter((key) => answers[key] !== undefined);

export const hasNoAnswers = (answers: ProfileAnswers): boolean =>
  listAnswered(answers).length === 0;

export function pickAnswers(answers: ProfileAnswers, keys: readonly AnswerKey[]): ProfileAnswers {
  return Object.fromEntries(
    listAnswered(answers)
      .filter((key) => keys.includes(key))
      .map((key) => [key, answers[key]]),
  );
}

export function omitAnswers(answers: ProfileAnswers, keys: readonly AnswerKey[]): ProfileAnswers {
  return pickAnswers(
    answers,
    ANSWER_KEYS.filter((key) => !keys.includes(key)),
  );
}

/** A weight and the pace to it are one answer: the backend wants both or neither. */
export const TARGET_KEYS = ['targetWeightKg', 'weeklyPaceKg'] as const satisfies AnswerKey[];

/** Only these two goals change the weight, so only they have a target. */
export function hasWeightTarget({ goal }: ProfileAnswers): boolean {
  return goal === 'loseFat' || goal === 'buildMuscle';
}

/** The same rule as in the backend. */
export function hasFittingTarget(answers: ProfileAnswers): boolean {
  const { goal, weightKg, targetWeightKg, weeklyPaceKg } = answers;
  if (!hasWeightTarget(answers) || weightKg === undefined) return false;
  if (targetWeightKg === undefined || weeklyPaceKg === undefined) return false;
  return goal === 'loseFat' ? targetWeightKg < weightKg : targetWeightKg > weightKg;
}

/** Without a target that a new goal or weight has made wrong. The backend clears it too. */
export const withoutWrongTarget = (answers: ProfileAnswers): ProfileAnswers =>
  hasFittingTarget(answers) ? answers : omitAnswers(answers, TARGET_KEYS);

/** What the user sees: the saved answers with the unsaved ones on top. */
export const mergeAnswers = (saved: ProfileAnswers, unsaved: ProfileAnswers): ProfileAnswers =>
  withoutWrongTarget({ ...saved, ...unsaved });
