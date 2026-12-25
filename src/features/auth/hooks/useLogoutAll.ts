import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { signOut } from '@/core/auth';

import { logoutAll } from '../fetchers/auth.fetchers';

/**
 * Signs out every device. If the request fails, the user stays signed in here too, because the
 * other devices still are.
 */
export function useLogoutAll(): UseMutationResult<void, Error, void> {
  return useMutation({ mutationFn: () => logoutAll(), onSuccess: () => signOut() });
}
