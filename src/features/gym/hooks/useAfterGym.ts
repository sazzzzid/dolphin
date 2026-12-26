import { router } from 'expo-router';

import { getOpenStep, useProfile } from '@/features/profile';

type AfterGym = {
  /** Every question of profile setup is answered. */
  isSetUp: boolean;
  goOn: () => void;
};

/** Where the gym pages lead: to the first open question, or Home when there is none. */
export function useAfterGym(): AfterGym {
  const { answers } = useProfile();
  const step = getOpenStep(answers);

  return {
    isSetUp: step === null,
    goOn: () =>
      router.navigate(step ? { pathname: '/profile-setup/[step]', params: { step } } : '/home'),
  };
}
