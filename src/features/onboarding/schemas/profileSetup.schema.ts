import { z } from 'zod';

import {
  DAYS_PER_WEEK,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  NAME_MAX_LENGTH,
  PACE_SCALE,
  WORKOUT_SCALE,
} from '../constants';
import { getLatestBirthDate, toPlainDate } from '../services/birthDate.service';

export const nameStepFormSchema = z.object({
  name: z
    .string()
    .trim()
    .normalize('NFC')
    .min(1, 'onboarding:error.nameMissing')
    .max(NAME_MAX_LENGTH, 'onboarding:error.nameTooLong'),
});

export type NameStepFormInput = z.input<typeof nameStepFormSchema>;

/** In the order they are shown. */
export const GOALS = [
  'loseFat',
  'buildMuscle',
  'getStronger',
  'improveStamina',
  'stayFit',
] as const;

export type Goal = (typeof GOALS)[number];

const goalSchema = z.enum(GOALS, 'onboarding:error.goalMissing');

export const goalStepFormSchema = z.object({
  // Nothing is picked at first, and then "Continue" explains what is missing.
  goal: z.custom<Goal | null>().pipe(goalSchema),
});

export type GoalStepFormInput = z.input<typeof goalStepFormSchema>;
export type GoalStepFormValues = z.output<typeof goalStepFormSchema>;

export const birthDateStepFormSchema = z.object({
  birthDate: z
    .object({ day: z.int(), month: z.int(), year: z.int() })
    .transform(toPlainDate)
    // Dates written like this sort in the order of time.
    .refine((date) => date <= getLatestBirthDate(new Date()), 'onboarding:error.tooYoung'),
});

export type BirthDateStepFormInput = z.input<typeof birthDateStepFormSchema>;
export type BirthDateStepFormValues = z.output<typeof birthDateStepFormSchema>;

/** In the order they are shown. */
export const SEX_ANSWERS = ['female', 'male', 'preferNotToSay'] as const;

export type Sex = (typeof SEX_ANSWERS)[number];

const sexSchema = z.enum(SEX_ANSWERS, 'onboarding:error.answerMissing');

export const sexStepFormSchema = z.object({
  // Nothing is picked at first, as with the goal.
  sex: z.custom<Sex | null>().pipe(sexSchema),
});

export type SexStepFormInput = z.input<typeof sexStepFormSchema>;
export type SexStepFormValues = z.output<typeof sexStepFormSchema>;

const HEIGHT_RANGE = 'onboarding:error.heightRange';

export const heightStepFormSchema = z.object({
  // `null` while the number is empty, such as just before typing a new one.
  heightCm: z
    .custom<number | null>()
    .pipe(z.number(HEIGHT_RANGE).min(MIN_HEIGHT_CM, HEIGHT_RANGE).max(MAX_HEIGHT_CM, HEIGHT_RANGE)),
});

export type HeightStepFormInput = z.input<typeof heightStepFormSchema>;
export type HeightStepFormValues = z.output<typeof heightStepFormSchema>;

const WEIGHT_RANGE = 'onboarding:error.weightRange';

const weightSchema = z
  // `null` while the number is empty.
  .custom<number | null>()
  .pipe(z.number(WEIGHT_RANGE).min(MIN_WEIGHT_KG, WEIGHT_RANGE).max(MAX_WEIGHT_KG, WEIGHT_RANGE));

export const weightStepFormSchema = z.object({ weightKg: weightSchema });

export type WeightStepFormInput = z.input<typeof weightStepFormSchema>;
export type WeightStepFormValues = z.output<typeof weightStepFormSchema>;

const paceSchema = z.number().min(PACE_SCALE.min).max(PACE_SCALE.max);

/** The target has to fit the goal, so the form needs both. */
export const makeTargetStepFormSchema = ({ goal, weightKg }: { goal: Goal; weightKg: number }) =>
  z.object({
    targetWeightKg: weightSchema.refine(
      (target) => (goal === 'loseFat' ? target < weightKg : target > weightKg),
      goal === 'loseFat' ? 'onboarding:error.targetTooHigh' : 'onboarding:error.targetTooLow',
    ),
    weeklyPaceKg: paceSchema,
  });

type TargetStepFormSchema = ReturnType<typeof makeTargetStepFormSchema>;
export type TargetStepFormInput = z.input<TargetStepFormSchema>;
export type TargetStepFormValues = z.output<TargetStepFormSchema>;

/** In the order they are shown. */
export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

export type Experience = (typeof EXPERIENCE_LEVELS)[number];

const experienceSchema = z.enum(EXPERIENCE_LEVELS, 'onboarding:error.answerMissing');

export const experienceStepFormSchema = z.object({
  experience: z.custom<Experience | null>().pipe(experienceSchema),
});

export type ExperienceStepFormInput = z.input<typeof experienceStepFormSchema>;
export type ExperienceStepFormValues = z.output<typeof experienceStepFormSchema>;

const trainingDaysSchema = z.int('onboarding:error.daysMissing').min(1).max(DAYS_PER_WEEK);

export const trainingDaysStepFormSchema = z.object({
  trainingDays: z.custom<number | null>().pipe(trainingDaysSchema),
});

export type TrainingDaysStepFormInput = z.input<typeof trainingDaysStepFormSchema>;
export type TrainingDaysStepFormValues = z.output<typeof trainingDaysStepFormSchema>;

export const workoutLengthStepFormSchema = z.object({
  workoutMinutes: z.int().min(WORKOUT_SCALE.min).max(WORKOUT_SCALE.max),
});

export type WorkoutLengthStepFormValues = z.output<typeof workoutLengthStepFormSchema>;

/** In the order they are shown. */
export const ACTIVITY_LEVELS = ['sitting', 'onFeet', 'veryActive'] as const;

export type Activity = (typeof ACTIVITY_LEVELS)[number];

const activitySchema = z.enum(ACTIVITY_LEVELS, 'onboarding:error.answerMissing');

export const activityStepFormSchema = z.object({
  activity: z.custom<Activity | null>().pipe(activitySchema),
});

export type ActivityStepFormInput = z.input<typeof activityStepFormSchema>;
export type ActivityStepFormValues = z.output<typeof activityStepFormSchema>;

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

export const interestsStepFormSchema = z.object({ interests: z.array(z.enum(INTERESTS)) });

export type InterestsStepFormValues = z.output<typeof interestsStepFormSchema>;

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

export const healthStepFormSchema = z.object({ health: z.array(z.enum(HEALTH_ANSWERS)) });

export type HealthStepFormValues = z.output<typeof healthStepFormSchema>;

/** Everything that is known so far. Also checks what comes back from the phone's storage. */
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
