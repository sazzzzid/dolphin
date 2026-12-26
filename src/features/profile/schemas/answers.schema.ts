import { z } from 'zod';

/** In the order they are shown. */
export const GOALS = [
  'loseFat',
  'buildMuscle',
  'getStronger',
  'improveStamina',
  'stayFit',
] as const;

export type Goal = (typeof GOALS)[number];

/** In the order they are shown. */
export const SEX_ANSWERS = ['female', 'male', 'preferNotToSay'] as const;

export type Sex = (typeof SEX_ANSWERS)[number];

/** In the order they are shown. */
export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export type Experience = (typeof EXPERIENCE_LEVELS)[number];

/** In the order they are shown. */
export const ACTIVITY_LEVELS = ['sitting', 'onFeet', 'veryActive'] as const;

export type Activity = (typeof ACTIVITY_LEVELS)[number];

/** In the order they are shown. */
export const INTERESTS = [
  'strength',
  'cardio',
  'yoga',
  'hiit',
  'crossfit',
  'boxing',
  'zumba',
  'swimming',
  'running',
  'sports',
] as const;

export type Interest = (typeof INTERESTS)[number];

/** In the order they are shown. */
export const HEALTH_ANSWERS = [
  'none',
  'knee',
  'lowerBack',
  'shoulder',
  'neck',
  'heartCondition',
  'highBloodPressure',
  'diabetes',
  'asthma',
  'other',
  'preferNotToSay',
] as const;

export type HealthAnswer = (typeof HEALTH_ANSWERS)[number];

/** `undefined` is not answered yet. An empty list is an answer: nothing was picked. */
export const profileAnswersSchema = z
  .object({
    name: z.string(),
    goal: z.enum(GOALS),
    /** `YYYY-MM-DD`. */
    birthDate: z.iso.date(),
    sex: z.enum(SEX_ANSWERS),
    heightCm: z.number(),
    weightKg: z.number(),
    targetWeightKg: z.number(),
    weeklyPaceKg: z.number(),
    experience: z.enum(EXPERIENCE_LEVELS),
    trainingDays: z.int(),
    workoutMinutes: z.int(),
    activity: z.enum(ACTIVITY_LEVELS),
    interests: z.array(z.enum(INTERESTS)),
    health: z.array(z.enum(HEALTH_ANSWERS)),
  })
  .partial();

export type ProfileAnswers = z.output<typeof profileAnswersSchema>;
export type AnswerKey = keyof ProfileAnswers;

export const ANSWER_KEYS: readonly AnswerKey[] = profileAnswersSchema.keyof().options;
