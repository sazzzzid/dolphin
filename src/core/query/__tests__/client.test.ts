import { AppError } from '@/core/errors';

import { getRetryDelay, shouldRetryQuery } from '../client';

it.each([
  ['NETWORK', true],
  ['TIMEOUT', true],
  ['SERVER', true],
  ['RATE_LIMITED', true],
  ['NOT_FOUND', false],
  ['FORBIDDEN', false],
  ['UNAUTHORIZED', false],
  ['CONTRACT', false],
  ['CANCELLED', false],
] as const)('%s: retry is %s', (code, expected) => {
  expect(shouldRetryQuery(0, new AppError(code, 'x'))).toBe(expected);
});

it('stops after two retries', () => {
  expect(shouldRetryQuery(2, new AppError('NETWORK', 'x'))).toBe(false);
});

it('waits longer each time, or as long as the backend asks', () => {
  expect([0, 1, 9].map((count) => getRetryDelay(count, new AppError('SERVER', 'x')))).toEqual([
    1_000, 2_000, 30_000,
  ]);
  expect(getRetryDelay(0, new AppError('RATE_LIMITED', 'x', { retryAfterSec: 12 }))).toBe(12_000);
});
