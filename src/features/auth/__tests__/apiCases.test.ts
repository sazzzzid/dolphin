import { saveTokens } from '@/core/auth/tokens';
import { AppError } from '@/core/errors';

import { AUTH_ERRORS } from '../constants';
import * as api from '../fetchers/auth.fetchers';
import { registerFormSchema } from '../schemas/auth.schema';
import {
  isWrongLogin,
  toEmailFormError,
  toFormError,
  toLoginBlock,
  toRegisterFormErrors,
  toResendProblem,
  toResetFailure,
  toVerifyFailure,
} from '../services/authErrors.service';

/**
 * Every documented reply of `dolphin-backend`, sent through the real fetchers, and what the user
 * gets to see. Replies were captured from the running backend. `/auth/refresh` and `/auth/session`
 * are covered in `core/auth/__tests__/session.test.ts` and `core/api/__tests__/client.test.ts`.
 */

const mockSecureStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockSecureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));

type Case = {
  status: number;
  code: string;
  fields?: Record<string, string>;
  retryAfter?: string;
};
const realFetch = globalThis.fetch;
const mockFetch = jest.fn();
const TOO_SMALL = 'Too small: expected string to have >=12 characters';
const email = 'maya@example.com';
const password = 'correct horse battery';

async function getError(call: () => Promise<unknown>, reply: Case): Promise<AppError> {
  const { status, code, fields, retryAfter = null } = reply;
  mockFetch.mockResolvedValue({
    status,
    ok: false,
    headers: { get: (name: string) => (name === 'retry-after' ? retryAfter : null) },
    text: async () =>
      JSON.stringify({ success: false, error: { code, message: code, fields, requestId: 'r' } }),
  });
  try {
    await call();
  } catch (error) {
    if (error instanceof AppError) return error;
  }
  throw new Error('Expected an AppError');
}

beforeEach(() => {
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const RATE_LIMITED: Case = { status: 429, code: 'RATE_LIMIT_EXCEEDED', retryAfter: '3600' };
const SERVER_FAULT: Case = { status: 500, code: 'INTERNAL_SERVER_ERROR' };
const BAD_JSON: Case = { status: 400, code: 'BAD_REQUEST' };
const TOO_LARGE: Case = { status: 413, code: 'BAD_REQUEST' };
const WRONG_PATH: Case = { status: 404, code: 'NOT_FOUND' };
const NO_BODY: Case = { status: 422, code: 'VALIDATION_ERROR', fields: { _root: 'Invalid input' } };
const invalid = (field: string, text = 'raw'): Case => ({
  status: 422,
  code: 'VALIDATION_ERROR',
  fields: { [field]: text },
});

describe('register', () => {
  it.each([
    [{ status: 409, code: 'EMAIL_ALREADY_EXISTS' }, 'email', AUTH_ERRORS.emailTaken],
    [invalid('password', TOO_SMALL), 'password', AUTH_ERRORS.passwordLength],
    [invalid('email', 'Enter a valid email address.'), 'email', AUTH_ERRORS.emailInvalid],
    [RATE_LIMITED, 'root', AUTH_ERRORS.rateLimited],
    [SERVER_FAULT, 'root', AUTH_ERRORS.server],
    [BAD_JSON, 'root', AUTH_ERRORS.unknown],
    [NO_BODY, 'root', AUTH_ERRORS.unknown],
    [TOO_LARGE, 'root', AUTH_ERRORS.unknown],
    [WRONG_PATH, 'root', AUTH_ERRORS.unknown],
  ])('%j', async (reply: Case, place, message) => {
    const error = await getError(() => api.register({ email, password }), reply);
    expect(toRegisterFormErrors(error)).toEqual([expect.objectContaining({ place, message })]);
  });

  it('accepts 12 spaces as a password and never trims it, like the backend', () => {
    const spaces = ' '.repeat(12);
    expect(registerFormSchema.parse({ email: '  Maya@Example.com ', password: spaces })).toEqual({
      email,
      password: spaces,
    });
    expect(registerFormSchema.safeParse({ email, password: 'x'.repeat(129) }).success).toBe(false);
  });
});

describe('verify-email', () => {
  it.each([
    [{ status: 400, code: 'INVALID_TOKEN' }, 'deadLink'],
    [{ status: 400, code: 'TOKEN_EXPIRED' }, 'deadLink'],
    [{ status: 400, code: 'TOKEN_ALREADY_USED' }, 'deadLink'],
    [invalid('token'), 'deadLink'],
    [{ status: 403, code: 'ACCOUNT_SUSPENDED' }, 'suspended'],
    [{ status: 403, code: 'ACCOUNT_DELETED' }, 'deleted'],
    [RATE_LIMITED, 'retry'],
    [SERVER_FAULT, 'retry'],
    // Not about the link, so never call it dead.
    [BAD_JSON, 'retry'],
    [NO_BODY, 'retry'],
  ])('%j is %s', async (reply: Case, failure) => {
    const error = await getError(() => api.verifyEmail({ token: 't' }), reply);
    expect(toVerifyFailure(error)).toBe(failure);
  });
});

describe('resend-verification and forgot-password', () => {
  it.each([
    [invalid('email'), 'email', AUTH_ERRORS.emailInvalid, AUTH_ERRORS.emailInvalid],
    [RATE_LIMITED, 'root', AUTH_ERRORS.rateLimited, AUTH_ERRORS.tooManyLinks],
    [SERVER_FAULT, 'root', AUTH_ERRORS.server, AUTH_ERRORS.server],
  ])('%j', async (reply: Case, place, inForm, onButton) => {
    for (const call of [api.resendVerification, api.forgotPassword]) {
      const error = await getError(() => call({ email }), reply);
      expect(toEmailFormError(error)).toMatchObject({ place, message: inForm });
      expect(toResendProblem(error).message).toBe(onButton);
    }
  });
});

describe('login', () => {
  const login = () => api.login({ email, password });

  it.each([
    [{ status: 401, code: 'INVALID_CREDENTIALS' }, true],
    [invalid('password', TOO_SMALL), true],
    [invalid('email'), true],
    // Nothing the user typed was wrong.
    [invalid('device'), false],
    [{ status: 401, code: 'SESSION_REVOKED' }, false],
    [{ status: 429, code: 'RATE_LIMIT_EXCEEDED' }, false],
    [SERVER_FAULT, false],
  ])('%j: is the login wrong? %s', async (reply: Case, isWrong) => {
    expect(isWrongLogin(await getError(login, reply))).toBe(isWrong);
  });

  it.each([
    ['EMAIL_NOT_VERIFIED', 'unverified'],
    ['ACCOUNT_SUSPENDED', 'suspended'],
    ['ACCOUNT_DELETED', 'deleted'],
  ])('403 %s opens the page for "%s"', async (code, block) => {
    expect(toLoginBlock(await getError(login, { status: 403, code }))).toBe(block);
  });

  it('knows how long to wait only when the backend says so', async () => {
    const perNetwork = await getError(login, { ...RATE_LIMITED, retryAfter: '872' });
    expect(perNetwork.options.retryAfterSec).toBe(872);
    const fifthWrongPassword = await getError(login, { ...RATE_LIMITED, retryAfter: undefined });
    expect(fifthWrongPassword.options.retryAfterSec).toBeUndefined();
  });

  it('asks to try again when a password reset ended the login halfway', async () => {
    const error = await getError(login, { status: 401, code: 'SESSION_REVOKED' });
    expect(toLoginBlock(error)).toBeNull();
    expect(toFormError(error, AUTH_ERRORS.rateLimited).message).toBe(AUTH_ERRORS.unknown);
  });
});

describe('reset-password', () => {
  it.each([
    [{ status: 400, code: 'INVALID_TOKEN' }, false, 'deadLink'],
    [{ status: 400, code: 'TOKEN_EXPIRED' }, false, 'deadLink'],
    [{ status: 400, code: 'TOKEN_ALREADY_USED' }, false, 'deadLink'],
    [{ status: 400, code: 'TOKEN_ALREADY_USED' }, true, 'maybeSaved'],
    [invalid('token'), false, 'deadLink'],
    // The link still works, so the user stays in the form.
    [invalid('newPassword', TOO_SMALL), false, 'invalidPassword'],
    [{ status: 403, code: 'ACCOUNT_DELETED' }, false, 'deleted'],
    [RATE_LIMITED, false, 'retry'],
    [SERVER_FAULT, false, 'retry'],
    [BAD_JSON, false, 'retry'],
    [NO_BODY, false, 'retry'],
  ])('%j, reply lost before: %s, is %s', async (reply: Case, wasReplyLost, failure) => {
    const call = () => api.resetPassword({ token: 't', newPassword: password });
    expect(toResetFailure(await getError(call, reply), wasReplyLost)).toBe(failure);
  });
});

it.each([['logout', api.logout] as const, ['logout-all', api.logoutAll] as const])(
  '%s sends exactly {} with the access token',
  async (path, call) => {
    await saveTokens({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
    });
    mockFetch.mockResolvedValue({
      status: 200,
      ok: true,
      headers: { get: () => null },
      text: async () => '{"success":true,"message":"Logged out.","data":null}',
    });
    await call();
    const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(new RegExp(`/v1/auth/${path}$`));
    expect(options.body).toBe('{}');
    expect(options.headers).toMatchObject({ Authorization: 'Bearer access-1' });
  },
);
