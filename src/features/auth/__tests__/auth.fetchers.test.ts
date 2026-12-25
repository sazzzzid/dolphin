import { saveTokens } from '@/core/auth/tokens';

import {
  forgotPassword,
  login,
  logout,
  logoutAll,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from '../fetchers/auth.fetchers';

const mockSecureStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockSecureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));

const ID = '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f';
const EXPIRES_AT = '2027-01-23T10:00:00.000Z';
const email = 'a@example.com';
const password = ' twelve chars ';
const tokens = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  accessTokenExpiresAt: EXPIRES_AT,
};
const account = { userId: ID, email, emailVerified: false };

const realFetch = globalThis.fetch;
const mockFetch = jest.fn();

function reply(status: number, body: unknown): void {
  mockFetch.mockResolvedValue({
    status,
    ok: status < 400,
    headers: { get: () => null },
    text: async () => JSON.stringify(body),
  });
}
const replyWith = (data: unknown) => reply(200, { success: true, message: 'ok', data });

beforeEach(async () => {
  await saveTokens({
    accessToken: 'access-0',
    refreshToken: 'refresh-0',
    accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  });
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const device = { deviceId: 'd1', platform: 'ios', appVersion: '1.0.0' } as const;

it.each([
  ['register', () => register({ email, password }), { email, password }, account],
  ['verify-email', () => verifyEmail({ token: 't' }), { token: 't' }, null],
  ['resend-verification', () => resendVerification({ email }), { email }, null],
  ['login', () => login({ email, password, device }), { email, password, device }, tokens],
  ['logout', () => logout(), {}, null],
  ['logout-all', () => logoutAll(), {}, null],
  ['forgot-password', () => forgotPassword({ email }), { email }, null],
  [
    'reset-password',
    () => resetPassword({ token: 't', newPassword: password }),
    { token: 't', newPassword: password },
    null,
  ],
])('POST /auth/%s sends the body and returns the data', async (path, call, body, data) => {
  replyWith(data);

  await expect(call()).resolves.toEqual(data ?? undefined);

  const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(url).toMatch(new RegExp(`/v1/auth/${path}$`));
  expect(options.method).toBe('POST');
  expect(JSON.parse(options.body as string)).toEqual(body);
  const needsLogin = path.startsWith('logout');
  expect(new Headers(options.headers).get('Authorization')).toBe(
    needsLogin ? 'Bearer access-0' : null,
  );
});

it('rejects a login reply without tokens', async () => {
  replyWith({ ...tokens, refreshToken: undefined });
  await expect(login({ email, password })).rejects.toMatchObject({ code: 'CONTRACT' });
});

it('never sends a password the backend would reject', async () => {
  await expect(register({ email, password: 'too short' })).rejects.toMatchObject({
    name: 'AppError',
    code: 'VALIDATION',
    options: { fieldErrors: { password: 'too_small' } },
  });
  expect(mockFetch).not.toHaveBeenCalled();
});

it('passes on the backend error code', async () => {
  reply(403, { success: false, error: { code: 'EMAIL_NOT_VERIFIED', message: 'x' } });
  await expect(login({ email, password })).rejects.toMatchObject({
    code: 'FORBIDDEN',
    options: { serverCode: 'EMAIL_NOT_VERIFIED' },
  });
});
