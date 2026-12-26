import { z } from 'zod';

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
