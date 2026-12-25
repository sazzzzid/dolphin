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

const FIRST_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 30_000;
const MS_PER_SECOND = 1_000;

/** Retrying can't fix a 404, a 403 or a wrong response shape. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return (
    failureCount < MAX_QUERY_RETRIES && error instanceof AppError && RETRYABLE_CODES.has(error.code)
  );
}

/** Waits as long as the backend asks. Otherwise 1 s, 2 s, 4 s and so on. */
export function getRetryDelay(failureCount: number, error: unknown): number {
  const retryAfterSec = error instanceof AppError ? error.options.retryAfterSec : undefined;
  return retryAfterSec
    ? retryAfterSec * MS_PER_SECOND
    : Math.min(FIRST_RETRY_DELAY_MS * 2 ** failureCount, MAX_RETRY_DELAY_MS);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      gcTime: GC_TIME_MS,
      retry: shouldRetryQuery,
      retryDelay: getRetryDelay,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
});
