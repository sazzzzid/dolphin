import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { SENSITIVE_MUTATION_GC_MS } from '../constants';
import { verifyEmail } from '../fetchers/auth.fetchers';
import type { VerifyEmailRequest } from '../schemas/auth.schema';

/** Confirms the email address with the token from the email link. */
export function useVerifyEmail(): UseMutationResult<void, Error, VerifyEmailRequest> {
  return useMutation({ mutationFn: verifyEmail, gcTime: SENSITIVE_MUTATION_GC_MS });
}
