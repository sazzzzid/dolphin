import { Platform } from 'react-native';

import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import Constants from 'expo-constants';

import { signIn } from '@/core/auth';

import { APP_VERSION_MAX_LENGTH, SENSITIVE_MUTATION_GC_MS } from '../constants';
import { login } from '../fetchers/auth.fetchers';
import type { LoginFormValues, LoginRequest } from '../schemas/auth.schema';

/** Stored with the session, so the backend can tell devices apart. */
function describeDevice(): LoginRequest['device'] {
  // The backend refuses the whole login when this is longer.
  const appVersion = Constants.expoConfig?.version?.slice(0, APP_VERSION_MAX_LENGTH);
  return Platform.OS === 'ios' || Platform.OS === 'android'
    ? { platform: Platform.OS, appVersion }
    : { appVersion };
}

/** Signs in and stores the tokens. The route guard then leaves the login screen by itself. */
export function useLogin(): UseMutationResult<void, Error, LoginFormValues> {
  return useMutation({
    mutationFn: async (credentials) => {
      await signIn(await login({ ...credentials, device: describeDevice() }));
    },
    gcTime: SENSITIVE_MUTATION_GC_MS,
  });
}
