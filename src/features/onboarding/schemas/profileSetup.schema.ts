import { z } from 'zod';

import { MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../constants';
import { toLocalPlainDate, toPlainDate } from '../services/birthDate.service';

const NAME_MAX_LENGTH = 100;

export const nameStepFormSchema = z.object({
  name: z
    .string()
    .trim()
    .normalize('NFC')
    .min(1, 'Enter your name.')
    .max(NAME_MAX_LENGTH, `Use at most ${NAME_MAX_LENGTH} characters.`),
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

const goalSchema = z.enum(GOALS, 'Pick a goal to continue.');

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
    .refine((date) => date <= toLocalPlainDate(new Date()), 'This date is in the future.'),
});

export type BirthDateStepFormInput = z.input<typeof birthDateStepFormSchema>;
export type BirthDateStepFormValues = z.output<typeof birthDateStepFormSchema>;

/** In the order they are shown. */
export const SEX_ANSWERS = ['female', 'male', 'preferNotToSay'] as const;

export type Sex = (typeof SEX_ANSWERS)[number];

const sexSchema = z.enum(SEX_ANSWERS, 'Pick an answer to continue.');

export const sexStepFormSchema = z.object({
  // Nothing is picked at first, as with the goal.
  sex: z.custom<Sex | null>().pipe(sexSchema),
});

export type SexStepFormInput = z.input<typeof sexStepFormSchema>;
export type SexStepFormValues = z.output<typeof sexStepFormSchema>;

const HEIGHT_RANGE = 'Enter a height from 120 to 220 cm, or 4 ft to 7 ft 2 in.';

export const heightStepFormSchema = z.object({
  // `null` while the number is empty, such as just before typing a new one.
  heightCm: z
    .custom<number | null>()
    .pipe(z.number(HEIGHT_RANGE).min(MIN_HEIGHT_CM, HEIGHT_RANGE).max(MAX_HEIGHT_CM, HEIGHT_RANGE)),
});

export type HeightStepFormInput = z.input<typeof heightStepFormSchema>;
export type HeightStepFormValues = z.output<typeof heightStepFormSchema>;
