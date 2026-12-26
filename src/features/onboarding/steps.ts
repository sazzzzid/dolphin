import { PROFILE_STEPS, type ProfileStep } from '@/features/profile';

import type { TextKey } from './types/text.types';

/** What comes after the questions, with an address like theirs. */
export const PROFILE_PAGES = [...PROFILE_STEPS, 'details', 'plan'] as const;

export type ProfilePage = (typeof PROFILE_PAGES)[number];

export const STEP_LABEL_KEY: Record<ProfileStep, TextKey> = {
  name: 'stepName.name',
  goal: 'stepName.goal',
  'birth-date': 'stepName.birthDate',
  sex: 'stepName.sex',
  height: 'stepName.height',
  weight: 'stepName.weight',
  target: 'stepName.target',
  experience: 'stepName.experience',
  'training-days': 'stepName.trainingDays',
  'workout-length': 'stepName.workoutLength',
  activity: 'stepName.activity',
  interests: 'stepName.interests',
  health: 'stepName.health',
};
