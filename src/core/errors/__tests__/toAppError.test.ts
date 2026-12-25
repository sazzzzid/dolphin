import { z } from 'zod';

import { AppError, appErrorFromResponse, toAppError } from '..';

describe('toAppError', () => {
  it.each([
    [400, 'VALIDATION'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [422, 'VALIDATION'],
    [426, 'UPGRADE_REQUIRED'],
    [429, 'RATE_LIMITED'],
    [500, 'SERVER'],
    [503, 'SERVER'],
    [418, 'UNKNOWN'],
  ])('maps HTTP %i to %s', (status, code) => {
    expect(appErrorFromResponse(status, undefined).code).toBe(code);
  });

  it('reads the backend error body', () => {
    const error = appErrorFromResponse(422, {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'x',
        fields: { email: 'bad' },
        requestId: 'r1',
      },
    });
    expect(error.options).toMatchObject({
      serverCode: 'VALIDATION_ERROR',
      fieldErrors: { email: 'bad' },
      requestId: 'r1',
    });
  });

  it.each([
    ['900', 900],
    ['Wed, 21 Oct 2026 07:28:00 GMT', undefined],
    ['0', undefined],
    [null, undefined],
  ])('reads Retry-After %s as %s seconds', (header, seconds) => {
    expect(appErrorFromResponse(429, undefined, header).options.retryAfterSec).toBe(seconds);
  });

  it('maps a Zod error to CONTRACT without its values', () => {
    const { error } = z.object({ email: z.email() }).safeParse({ email: 'secret-value' });
    const appError = toAppError(error);
    expect(appError.code).toBe('CONTRACT');
    expect(appError.message).toContain('email');
    expect(appError.message).not.toContain('secret-value');
  });

  it('maps anything else to UNKNOWN', () => {
    expect(toAppError(new Error('boom')).code).toBe('UNKNOWN');
  });

  it('returns an AppError unchanged', () => {
    const error = new AppError('SERVER', 'x');
    expect(toAppError(error)).toBe(error);
  });
});
