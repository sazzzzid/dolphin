import { queryOptions, skipToken, useQuery, type UseQueryResult } from '@tanstack/react-query';

import { toAppError } from '@/core/errors';
import { shouldRetryQuery } from '@/core/query';

import { fetchProfile } from '../fetchers/profile.fetchers';
import { profileKeys } from '../fetchers/profile.keys';

import type { Profile } from '../schemas/profile.schema';

/**
 * The profile as the backend has it. Only in memory, because it holds health answers. Signing out
 * clears it.
 */
export const profileQuery = (userId: string | null) =>
  queryOptions({
    queryKey: profileKeys.mine(userId),
    queryFn: userId ? ({ signal }) => fetchProfile(signal) : skipToken,
    // Once and soon, because the opening screen waits for it, and the page after it has a button to
    // retry. After a 429 the backend may ask for a whole minute.
    retry: (failureCount, error) =>
      failureCount < 1 &&
      shouldRetryQuery(failureCount, error) &&
      toAppError(error).code !== 'RATE_LIMITED',
  });

export function useProfileQuery(userId: string | null): UseQueryResult<Profile> {
  return useQuery(profileQuery(userId));
}
