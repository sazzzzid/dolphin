import { z } from 'zod';

import {
  type Activity,
  ACTIVITY_LEVELS,
  EXPERIENCE_LEVELS,
  type Goal,
  GOALS,
  HEALTH_ANSWERS,
  type HealthAnswer,
  INTERESTS,
  type ProfileAnswers,
  profileAnswersSchema,
  type Sex,
  SEX_ANSWERS,
} from './answers.schema';

/**
 * How the API writes the answers. This file is the only place that knows it. Experience and
 * interests are the same on both sides.
 */
const API_GOAL = {
  loseFat: 'lose_fat',
  buildMuscle: 'build_muscle',
  getStronger: 'get_stronger',
  improveStamina: 'improve_stamina',
  stayFit: 'stay_fit',
} as const satisfies Record<Goal, string>;

const API_SEX = {
  female: 'female',
  male: 'male',
  preferNotToSay: 'prefer_not_to_say',
} as const satisfies Record<Sex, string>;

const API_ACTIVITY = {
  sitting: 'sitting',
  onFeet: 'on_feet',
  veryActive: 'very_active',
} as const satisfies Record<Activity, string>;

const API_HEALTH = {
  none: 'none',
  knee: 'knee',
  lowerBack: 'lower_back',
  shoulder: 'shoulder',
  neck: 'neck',
  heartCondition: 'heart_condition',
  highBloodPressure: 'high_blood_pressure',
  diabetes: 'diabetes',
  asthma: 'asthma',
  other: 'other',
  preferNotToSay: 'prefer_not_to_say',
} as const satisfies Record<HealthAnswer, string>;

/** A value that a newer backend added counts as no answer, so an old app keeps working. */
const oneOf = <Value extends string>(
  values: readonly Value[],
  toApiValue: (value: Value) => string = (value) => value,
) =>
  z
    .string()
    .nullable()
    .transform((apiValue) => values.find((value) => toApiValue(value) === apiValue));

/** `null` is not answered, and `[]` is answered with nothing. */
const listOf = <Value extends string>(
  values: readonly Value[],
  toApiValue: (value: Value) => string = (value) => value,
) =>
  z
    .array(z.string())
    .nullable()
    .transform((apiValues) =>
      apiValues?.flatMap(
        (apiValue) => values.find((value) => toApiValue(value) === apiValue) ?? [],
      ),
    );

const orUndefined = <Schema extends z.ZodType>(schema: Schema) =>
  schema.nullable().transform((value) => value ?? undefined);

/** The `data` of both endpoints. The app doesn't use `email` and `updatedAt` yet. */
export const profileReplySchema = z
  .object({
    name: orUndefined(z.string()),
    goal: oneOf(GOALS, (goal) => API_GOAL[goal]),
    birthDate: orUndefined(z.iso.date()),
    sex: oneOf(SEX_ANSWERS, (sex) => API_SEX[sex]),
    heightCm: orUndefined(z.number()),
    weightKg: orUndefined(z.number()),
    targetWeightKg: orUndefined(z.number()),
    weeklyPaceKg: orUndefined(z.number()),
    experience: oneOf(EXPERIENCE_LEVELS),
    trainingDays: orUndefined(z.int()),
    workoutMinutes: orUndefined(z.int()),
    activity: oneOf(ACTIVITY_LEVELS, (activity) => API_ACTIVITY[activity]),
    interests: listOf(INTERESTS),
    health: listOf(HEALTH_ANSWERS, (answer) => API_HEALTH[answer]),
    isComplete: z.boolean(),
  })
  .transform(({ isComplete, ...answers }): Profile => ({ answers, isComplete }));

export type Profile = {
  answers: ProfileAnswers;
  /** The backend has every answer that this user needs to give. */
  isComplete: boolean;
};

/**
 * The body of a save. Answers that are left out don't change. `undefined` is dropped from JSON, and
 * `null` never gets here, because the API refuses it.
 */
export const saveRequestSchema = profileAnswersSchema.transform(
  ({ goal, sex, activity, health, ...others }) => ({
    ...others,
    goal: goal && API_GOAL[goal],
    sex: sex && API_SEX[sex],
    activity: activity && API_ACTIVITY[activity],
    health: health?.map((answer) => API_HEALTH[answer]),
  }),
);
