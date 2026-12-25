import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { SENSITIVE_MUTATION_GC_MS } from '../constants';
import { resetPassword } from '../fetchers/auth.fetchers';
import type { ResetPasswordRequest } from '../schemas/auth.schema';

/** Signs the user out on every device and returns no tokens, so send them to login. */
export function useResetPassword(): UseMutationResult<void, Error, ResetPasswordRequest> {
  return useMutation({ mutationFn: resetPassword, gcTime: SENSITIVE_MUTATION_GC_MS });
}
