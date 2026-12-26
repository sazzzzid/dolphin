import type { ProfileAnswers } from './schemas/profileSetup.schema';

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
