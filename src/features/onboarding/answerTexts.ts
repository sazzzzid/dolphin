import type {
  Activity,
  Experience,
  Goal,
  HealthAnswer,
  Interest,
  Sex,
} from './schemas/profileSetup.schema';

export const GOAL_TITLE: Record<Goal, string> = {
  loseFat: 'Lose fat',
  buildMuscle: 'Build muscle',
  getStronger: 'Get stronger',
  improveStamina: 'Improve stamina',
  stayFit: 'Stay fit',
};

export const SEX_TITLE: Record<Sex, string> = {
  female: 'Female',
  male: 'Male',
  preferNotToSay: 'Prefer not to say',
};

export const EXPERIENCE_TITLE: Record<Experience, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const ACTIVITY_TITLE: Record<Activity, string> = {
  sitting: 'Mostly sitting',
  onFeet: 'On my feet',
  veryActive: 'Very active',
};

export const INTEREST_TITLE: Record<Interest, string> = {
  strength: 'Strength',
  cardio: 'Cardio',
  yoga: 'Yoga',
  hiit: 'HIIT',
  crossfit: 'CrossFit',
  boxing: 'Boxing',
  zumba: 'Zumba',
  swimming: 'Swimming',
  running: 'Running',
  sports: 'Sports',
};

export const HEALTH_TITLE: Record<HealthAnswer, string> = {
  none: 'None',
  knee: 'Knee',
  lowerBack: 'Lower back',
  shoulder: 'Shoulder',
  neck: 'Neck',
  heartCondition: 'Heart condition',
  highBloodPressure: 'High blood pressure',
  diabetes: 'Diabetes',
  asthma: 'Asthma',
  other: 'Other',
  preferNotToSay: 'Prefer not to say',
};
