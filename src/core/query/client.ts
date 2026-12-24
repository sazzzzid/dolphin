import { QueryClient } from '@tanstack/react-query';

import { AppError, type AppErrorCode } from '../errors';

const STALE_TIME_MS = 60_000;
const GC_TIME_MS = 5 * 60_000;
const MAX_QUERY_RETRIES = 2;

const RETRYABLE_CODES: ReadonlySet<AppErrorCode> = new Set([
  'NETWORK',
  'TIMEOUT',
  'SERVER',
  'RATE_LIMITED',
]);

/** Retrying can't fix a 404, a 403 or a wrong response shape. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return (
    failureCount < MAX_QUERY_RETRIES && error instanceof AppError && RETRYABLE_CODES.has(error.code)
  );
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      gcTime: GC_TIME_MS,
      retry: shouldRetryQuery,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
});
