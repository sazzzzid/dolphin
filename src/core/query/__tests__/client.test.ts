import { AppError } from '@/core/errors';

import { shouldRetryQuery } from '../client';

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
