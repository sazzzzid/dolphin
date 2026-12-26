import auth from '@/locales/en/auth.json';
import common from '@/locales/en/common.json';
import errors from '@/locales/en/errors.json';
import gym from '@/locales/en/gym.json';
import home from '@/locales/en/home.json';
import onboarding from '@/locales/en/onboarding.json';
import units from '@/locales/en/units.json';

/** English comes first: every other language needs the same keys, and falls back to it. */
export const resources = {
  en: { auth, common, errors, gym, home, onboarding, units },
} as const;

export type Language = keyof typeof resources;
