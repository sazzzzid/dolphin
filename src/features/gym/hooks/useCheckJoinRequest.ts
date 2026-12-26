import { useMutation, type UseMutationResult, useQueryClient } from '@tanstack/react-query';

import type { JoinRequest } from '../types/joinRequest.types';
import { joinRequestQuery } from './useJoinRequest';

/** Asks for the gym's answer when the user wants to know. Fails at once, without retries. */
export function useCheckJoinRequest(): UseMutationResult<JoinRequest | null, Error, void> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => queryClient.fetchQuery({ ...joinRequestQuery, staleTime: 0, retry: false }),
  });
}
