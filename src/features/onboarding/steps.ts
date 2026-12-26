import type { ProfileAnswers } from './schemas/profileSetup.schema';
import type { TextKey } from './types/text.types';

/** The questions in their order. Also the last part of their address, `/profile-setup/goal`. */
export const PROFILE_STEPS = [
  'name',
  'goal',
  'birth-date',
  'sex',
  'height',
  'weight',
  'target',
  'experience',
  'training-days',
  'workout-length',
  'activity',
  'interests',
  'health',
] as const;

export type ProfileStep = (typeof PROFILE_STEPS)[number];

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

/** The answer that shows that a question is done. */
export const STEP_ANSWER: Record<ProfileStep, keyof ProfileAnswers> = {
  name: 'name',
  goal: 'goal',
  'birth-date': 'birthDate',
  sex: 'sex',
  height: 'heightCm',
  weight: 'weightKg',
  target: 'targetWeightKg',
  experience: 'experience',
  'training-days': 'trainingDays',
  'workout-length': 'workoutMinutes',
  activity: 'activity',
  interests: 'interests',
  health: 'health',
};
