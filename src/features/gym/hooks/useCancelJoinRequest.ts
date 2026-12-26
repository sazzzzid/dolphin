import { useMutation, type UseMutationResult, useQueryClient } from '@tanstack/react-query';

import { joinRequestApi } from '../fetchers/joinRequest.fetchers';
import { joinRequestKeys } from '../fetchers/joinRequest.keys';

export function useCancelJoinRequest(): UseMutationResult<void, Error, void> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await joinRequestApi.cancel();
      // A check that is still running would bring the request back.
      await queryClient.cancelQueries({ queryKey: joinRequestKeys.current });
    },
    onSuccess: () => queryClient.setQueryData(joinRequestKeys.current, null),
  });
}
