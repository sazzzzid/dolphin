import type {
  Activity,
  Experience,
  Goal,
  HealthAnswer,
  Interest,
  Sex,
} from './schemas/profileSetup.schema';
import type { TextKey } from './types/text.types';

export const GOAL_TITLE_KEY = {
  loseFat: 'goal.loseFat',
  buildMuscle: 'goal.buildMuscle',
  getStronger: 'goal.getStronger',
  improveStamina: 'goal.improveStamina',
  stayFit: 'goal.stayFit',
} as const satisfies Record<Goal, TextKey>;

export const SEX_TITLE_KEY = {
  female: 'sex.female',
  male: 'sex.male',
  preferNotToSay: 'sex.preferNotToSay',
} as const satisfies Record<Sex, TextKey>;

export const EXPERIENCE_TITLE_KEY = {
  beginner: 'experience.beginner',
  intermediate: 'experience.intermediate',
  advanced: 'experience.advanced',
} as const satisfies Record<Experience, TextKey>;

export const ACTIVITY_TITLE_KEY = {
  sitting: 'activity.sitting',
  onFeet: 'activity.onFeet',
  veryActive: 'activity.veryActive',
} as const satisfies Record<Activity, TextKey>;

export const INTEREST_TITLE_KEY = {
  strength: 'interest.strength',
  cardio: 'interest.cardio',
  yoga: 'interest.yoga',
  hiit: 'interest.hiit',
  crossfit: 'interest.crossfit',
  boxing: 'interest.boxing',
  zumba: 'interest.zumba',
  swimming: 'interest.swimming',
  running: 'interest.running',
  sports: 'interest.sports',
} as const satisfies Record<Interest, TextKey>;

export const HEALTH_TITLE_KEY = {
  none: 'health.none',
  knee: 'health.knee',
  lowerBack: 'health.lowerBack',
  shoulder: 'health.shoulder',
  neck: 'health.neck',
  heartCondition: 'health.heartCondition',
  highBloodPressure: 'health.highBloodPressure',
  diabetes: 'health.diabetes',
  asthma: 'health.asthma',
  other: 'health.other',
  preferNotToSay: 'health.preferNotToSay',
} as const satisfies Record<HealthAnswer, TextKey>;
