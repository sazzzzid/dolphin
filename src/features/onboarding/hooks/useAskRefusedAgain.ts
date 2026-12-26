import { useEffect, useRef } from 'react';

import { router, useSegments } from 'expo-router';

import { type ProfileAnswers, useProfile } from '@/features/profile';

/** Opens the question of an answer that was refused after setup had ended, once for each refusal. */
export function useAskRefusedAgain(): void {
  const { refused, refusedStep } = useProfile();
  const isOnTabs = useSegments().some((segment) => segment === '(tabs)');
  // Not `refused`: an answer can be refused while the opening screen still covers the app.
  const lastAsked = useRef<ProfileAnswers | null>(null);

  useEffect(() => {
    if (!refusedStep || !isOnTabs || lastAsked.current === refused) return;
    lastAsked.current = refused;
    router.push({ pathname: '/profile-setup/[step]', params: { step: refusedStep } });
  }, [isOnTabs, refused, refusedStep]);
}
