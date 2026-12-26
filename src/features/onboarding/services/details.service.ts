import {
  ACTIVITY_TITLE_KEY,
  EXPERIENCE_TITLE_KEY,
  GOAL_TITLE_KEY,
  HEALTH_TITLE_KEY,
  SEX_TITLE_KEY,
} from '../answerTexts';
import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import type { ProfileStep } from '../steps';
import type { Translate } from '../types/text.types';
import { formatHeight } from './height.service';
import { formatKilos } from './weight.service';

type Writers = {
  t: Translate;
  /** Writes a date like `YYYY-MM-DD` for people. */
  plainDate: (plainDate: string) => string;
};

/** `null` when there is no answer yet. */
function findAnswerText(
  step: ProfileStep,
  answers: ProfileAnswers,
  { t, plainDate }: Writers,
): string | null {
  const { goal, birthDate, sex, heightCm, weightKg, targetWeightKg, experience } = answers;
  const { trainingDays, workoutMinutes, activity, interests, health } = answers;

  switch (step) {
    case 'name':
      return answers.name ?? null;
    case 'goal':
      return goal ? t(GOAL_TITLE_KEY[goal]) : null;
    case 'birth-date':
      return birthDate ? plainDate(birthDate) : null;
    case 'sex':
      return sex ? t(SEX_TITLE_KEY[sex]) : null;
    case 'height':
      return heightCm === undefined ? null : formatHeight(Math.round(heightCm), 'cm', t);
    case 'weight':
      return weightKg === undefined ? null : formatKilos(weightKg, t);
    case 'target':
      return targetWeightKg === undefined ? null : formatKilos(targetWeightKg, t);
    case 'experience':
      return experience ? t(EXPERIENCE_TITLE_KEY[experience]) : null;
    case 'training-days':
      return trainingDays === undefined ? null : t('days', { count: trainingDays });
    case 'workout-length':
      return workoutMinutes === undefined ? null : t('units:value.min', { value: workoutMinutes });
    case 'activity':
      return activity ? t(ACTIVITY_TITLE_KEY[activity]) : null;
    case 'interests':
      return interests ? t('picked', { count: interests.length }) : null;
    case 'health': {
      const [first, second] = health ?? [];
      if (!first) return null;
      return second ? t('picked', { count: health?.length }) : t(HEALTH_TITLE_KEY[first]);
    }
  }
}

/** An answer in a few words, for the list of details. */
export function getAnswerText(
  step: ProfileStep,
  answers: ProfileAnswers,
  writers: Writers,
): string {
  return findAnswerText(step, answers, writers) ?? writers.t('notSet');
}
