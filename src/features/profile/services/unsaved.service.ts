import {
  hasFittingTarget,
  isSameAnswer,
  listAnswered,
  omitAnswers,
  TARGET_KEYS,
} from './answers.service';

import type { AppError } from '@/core/errors';
import type { AnswerKey, ProfileAnswers } from '../schemas/answers.schema';

const isTargetKey = (key: AnswerKey): boolean => TARGET_KEYS.some((each) => each === key);

/** Half a target can't be sent, so its two answers are only taken out together. */
const withoutHalfTarget = (keys: AnswerKey[]): AnswerKey[] =>
  TARGET_KEYS.every((key) => keys.includes(key)) ? keys : keys.filter((key) => !isTargetKey(key));

/** `interests.1` is about `interests`. A target and its pace are refused together. */
export function findRefusedKeys(error: AppError, sent: ProfileAnswers): AnswerKey[] {
  const names = Object.keys(error.options.fieldErrors ?? {}).map((field) => field.split('.')[0]);
  const keys = listAnswered(sent).filter((key) => names.includes(key));
  return keys.some(isTargetKey) ? [...new Set([...keys, ...TARGET_KEYS])] : keys;
}

/** The keys whose answer is still the one that was sent. The user may have changed the others. */
export function listUnchanged(now: ProfileAnswers, sent: ProfileAnswers): AnswerKey[] {
  return withoutHalfTarget(
    listAnswered(sent).filter((key) => now[key] === undefined || isSameAnswer(now[key], sent[key])),
  );
}

/** Without answers that were refused before exactly as they are. */
export function omitRefusedAgain(added: ProfileAnswers, refused: ProfileAnswers): ProfileAnswers {
  const same = listAnswered(added).filter((key) => isSameAnswer(added[key], refused[key]));
  return omitAnswers(added, withoutHalfTarget(same));
}

/**
 * Leaves out what the backend has already, and a target that makes no sense any more. Answers in
 * `uncertain` may be different in the backend than in `saved`, so they always stay.
 */
export function cleanUnsaved(
  unsaved: ProfileAnswers,
  saved: ProfileAnswers,
  uncertain: ReadonlySet<AnswerKey>,
): ProfileAnswers {
  const savedKeys = listAnswered(unsaved).filter(
    (key) => !uncertain.has(key) && isSameAnswer(unsaved[key], saved[key]),
  );
  const rest = omitAnswers(unsaved, withoutHalfTarget(savedKeys));
  const isTargetWrong =
    listAnswered(rest).some(isTargetKey) && !hasFittingTarget({ ...saved, ...rest });
  return isTargetWrong ? omitAnswers(rest, TARGET_KEYS) : rest;
}
