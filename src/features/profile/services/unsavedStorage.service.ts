import { z } from 'zod';

import { secureStorage } from '@/core/storage/secure';

import { ANSWER_KEYS, type ProfileAnswers, profileAnswersSchema } from '../schemas/answers.schema';
import { hasNoAnswers } from './answers.service';

const { PROFILE_ANSWERS } = secureStorage.keys;

const storedSchema = z.object({
  userId: z.string(),
  answers: z.record(z.string(), z.unknown()),
});

/** One damaged answer must not take the others with it. */
function readValidAnswers(stored: Record<string, unknown>): ProfileAnswers {
  return ANSWER_KEYS.reduce<ProfileAnswers>(
    (answers, key) => ({
      ...answers,
      ...profileAnswersSchema.safeParse({ [key]: stored[key] }).data,
    }),
    {},
  );
}

/** One after the other, so an old write can't end up last. */
let lastTask: Promise<unknown> = Promise.resolve();
function inOrder<Result>(task: () => Promise<Result>): Promise<Result> {
  const run = async () => {
    try {
      await lastTask;
    } catch {
      // Whoever started that task has dealt with it.
    }
    return task();
  };
  const result = run();
  lastTask = result;
  return result;
}

async function readStored(): Promise<z.output<typeof storedSchema> | null> {
  try {
    return storedSchema.parse(JSON.parse((await secureStorage.get(PROFILE_ANSWERS)) ?? 'null'));
  } catch {
    // Nothing there, or nothing that can be read. The questions are simply asked again.
    return null;
  }
}

/**
 * The answers on this phone that the backend may not have yet. Also what earlier versions of the app
 * stored. Those of another user are deleted, not returned.
 */
export function readUnsaved(userId: string): Promise<ProfileAnswers> {
  return inOrder(async () => {
    const stored = await readStored();
    if (stored?.userId === userId) return readValidAnswers(stored.answers);
    if (stored) await removeQuietly();
    return {};
  });
}

/** Removes the entry when everything is saved. */
export function writeUnsaved(userId: string, answers: ProfileAnswers): Promise<void> {
  return inOrder(async () => {
    if (hasNoAnswers(answers)) {
      await removeQuietly();
      return;
    }
    try {
      await secureStorage.set(PROFILE_ANSWERS, JSON.stringify({ userId, answers }));
    } catch {
      // They are still in memory and on their way to the backend. Nothing better can be done.
    }
  });
}

/** After signing out. Leaves the answers of someone who has signed in since then. */
export function forgetUnsaved(userId: string): Promise<void> {
  return inOrder(async () => {
    if ((await readStored())?.userId === userId) await removeQuietly();
  });
}

async function removeQuietly(): Promise<void> {
  try {
    await secureStorage.remove(PROFILE_ANSWERS);
  } catch {
    // The next write or sign-out tries again.
  }
}
