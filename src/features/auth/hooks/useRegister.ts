import { useMutation, type UseMutationResult } from '@tanstack/react-query';

import { SENSITIVE_MUTATION_GC_MS } from '../constants';
import { register } from '../fetchers/auth.fetchers';
import type { RegisteredAccount, RegisterRequest } from '../schemas/auth.schema';

/** Does not sign the user in. They must open the link in the email first. */
export function useRegister(): UseMutationResult<RegisteredAccount, Error, RegisterRequest> {
  return useMutation({ mutationFn: register, gcTime: SENSITIVE_MUTATION_GC_MS });
}
