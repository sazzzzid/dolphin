import { formatShortDate } from '@/shared/utils';

import {
  ACTIVITY_TITLE,
  EXPERIENCE_TITLE,
  GOAL_TITLE,
  HEALTH_TITLE,
  SEX_TITLE,
} from '../answerTexts';
import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import type { ProfileStep } from '../steps';
import { fromPlainDate } from './birthDate.service';
import { formatWeight } from './weight.service';

export const toDays = (count: number): string => `${count} ${count === 1 ? 'day' : 'days'}`;

export function formatBirthDate(birthDate: string): string {
  const { day, month, year } = fromPlainDate(birthDate);
  return formatShortDate(new Date(year, month - 1, day));
}

export const formatInterests = (interests: readonly string[]): string =>
  interests.length ? `${interests.length} picked` : 'None picked';

function formatHealth(health: NonNullable<ProfileAnswers['health']>): string | null {
  const [first] = health;
  if (!first) return null;
  return health.length === 1 ? HEALTH_TITLE[first] : `${health.length} picked`;
}

const formatKilos = (weightKg: number): string => `${formatWeight(weightKg)} kg`;

function format<Answer>(
  answer: Answer | undefined,
  toText: (answer: Answer) => string | null,
): string {
  return (answer === undefined ? null : toText(answer)) ?? 'Not set';
}

/** An answer in a few words, for the list of details. */
export function getAnswerText(step: ProfileStep, answers: ProfileAnswers): string {
  switch (step) {
    case 'name':
      return format(answers.name, (name) => name);
    case 'goal':
      return format(answers.goal, (goal) => GOAL_TITLE[goal]);
    case 'birth-date':
      return format(answers.birthDate, formatBirthDate);
    case 'sex':
      return format(answers.sex, (sex) => SEX_TITLE[sex]);
    case 'height':
      return format(answers.heightCm, (heightCm) => `${Math.round(heightCm)} cm`);
    case 'weight':
      return format(answers.weightKg, formatKilos);
    case 'target':
      return format(answers.targetWeightKg, formatKilos);
    case 'experience':
      return format(answers.experience, (experience) => EXPERIENCE_TITLE[experience]);
    case 'training-days':
      return format(answers.trainingDays, toDays);
    case 'workout-length':
      return format(answers.workoutMinutes, (minutes) => `${minutes} min`);
    case 'activity':
      return format(answers.activity, (activity) => ACTIVITY_TITLE[activity]);
    case 'interests':
      return format(answers.interests, formatInterests);
    case 'health':
      return format(answers.health, formatHealth);
  }
}
