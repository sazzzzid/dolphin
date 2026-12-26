import { queryOptions, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { joinRequestApi } from '../fetchers/joinRequest.fetchers';
import { joinRequestKeys } from '../fetchers/joinRequest.keys';
import type { JoinRequest } from '../types/joinRequest.types';

export const joinRequestQuery = queryOptions({
  queryKey: joinRequestKeys.current,
  queryFn: ({ signal }) => joinRequestApi.fetch(signal),
  // Someone who opens the app again wants to know now if the gym has answered.
  refetchOnWindowFocus: 'always',
});

/** The request of the signed-in user, or `null` when there is none. */
export function useJoinRequest(): UseQueryResult<JoinRequest | null> {
  return useQuery(joinRequestQuery);
}
