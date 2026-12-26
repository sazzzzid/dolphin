import { apiClient } from '@/core/api';

import { type Profile, profileReplySchema, saveRequestSchema } from '../schemas/profile.schema';

import type { ProfileAnswers } from '../schemas/answers.schema';

const PROFILE_URL = '/me/profile';

/** The profile of whoever is signed in. */
export const fetchProfile = (signal?: AbortSignal): Promise<Profile> =>
  apiClient.get(PROFILE_URL, { schema: profileReplySchema, signal });

/** Saves only these answers, and returns the whole profile. One wrong answer refuses them all. */
export const saveProfile = (answers: ProfileAnswers): Promise<Profile> =>
  apiClient.patch(PROFILE_URL, saveRequestSchema.parse(answers), { schema: profileReplySchema });
