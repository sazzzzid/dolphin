import { z } from 'zod';

import { secureStorage } from '@/core/storage/secure';

import { type ProfileAnswers, profileAnswersSchema } from '../schemas/profileSetup.schema';

const { PROFILE_ANSWERS } = secureStorage.keys;

const storedSchema = z.object({ userId: z.string(), answers: profileAnswersSchema });

/** Nothing for another user, or when it can't be read. Then the questions simply start empty. */
export async function readAnswers(userId: string): Promise<ProfileAnswers> {
  try {
    const stored = storedSchema.parse(
      JSON.parse((await secureStorage.get(PROFILE_ANSWERS)) ?? 'null'),
    );
    return stored.userId === userId ? stored.answers : {};
  } catch {
    return {};
  }
}

export async function writeAnswers(userId: string, answers: ProfileAnswers): Promise<void> {
  try {
    await secureStorage.set(PROFILE_ANSWERS, JSON.stringify({ userId, answers }));
  } catch {
    // They are still in memory. Only closing the app would lose them, and nothing better can be done.
  }
}
