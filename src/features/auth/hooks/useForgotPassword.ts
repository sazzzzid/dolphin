import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { SENSITIVE_MUTATION_GC_MS } from '../constants';
import { forgotPassword } from '../fetchers/auth.fetchers';
import type { EmailRequest } from '../schemas/auth.schema';

/** Always succeeds, even when no account uses that email. Never tell the user which it was. */
export function useForgotPassword(): UseMutationResult<void, Error, EmailRequest> {
  return useMutation({ mutationFn: forgotPassword, gcTime: SENSITIVE_MUTATION_GC_MS });
}
