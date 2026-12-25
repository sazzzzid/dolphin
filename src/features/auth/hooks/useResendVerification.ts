import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { SENSITIVE_MUTATION_GC_MS } from '../constants';
import { resendVerification } from '../fetchers/auth.fetchers';
import type { EmailRequest } from '../schemas/auth.schema';

/** Always succeeds, even when no account uses that email. Never tell the user which it was. */
export function useResendVerification(): UseMutationResult<void, Error, EmailRequest> {
  return useMutation({ mutationFn: resendVerification, gcTime: SENSITIVE_MUTATION_GC_MS });
}
