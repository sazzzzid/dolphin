import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { signOut } from '@/core/auth';

import { logout } from '../fetchers/auth.fetchers';

/** Signs out this device. Forgets the user here even if the request fails. */
export function useLogout(): UseMutationResult<void, Error, void> {
  return useMutation({ mutationFn: () => signOut(logout) });
}
