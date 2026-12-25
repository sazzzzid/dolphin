import { apiClient } from '@/core/api';
import { queryClient } from '@/core/query';
import { resumeSession, signIn, signOut, startSession } from '../session';
import { type SessionState, useSessionStore } from '../session.store';

const mockSecureStore = new Map<string, string>();
const mockKvStore = new Map<string, string>();
const mockStoreIsBroken = { current: false };

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    if (mockStoreIsBroken.current) throw new Error('keystore unavailable');
    return mockSecureStore.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));
jest.mock('expo-sqlite/kv-store', () => ({
  getItem: async (key: string) => mockKvStore.get(key) ?? null,
  setItem: async (key: string, value: string) => void mockKvStore.set(key, value),
}));

const ID = '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f';
const user = { id: ID, email: 'maya@example.com' };
const tokens = (id: string) => ({
  accessToken: `access-${id}`,
  refreshToken: `refresh-${id}`,
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
});

type Reply = { status: number; body: unknown };
const ok = (data: unknown): Reply => ({ status: 200, body: { success: true, data } });
const fail = (status: number, code: string): Reply => ({
  status,
  body: { success: false, error: { code, message: 'raw' } },
});
const refresh = jest.fn<Reply, []>();
const session = jest.fn<Reply, []>();
const offline = () => {
  throw new TypeError('Network request failed');
};
const realFetch = globalThis.fetch;
const current = () => useSessionStore.getState();

beforeEach(async () => {
  mockStoreIsBroken.current = false;
  await signOut();
  mockKvStore.set('is_installed', 'true');
  mockSecureStore.set('refresh_token', 'refresh-0');
  refresh.mockReset().mockReturnValue(ok(tokens('1')));
  session.mockReset().mockReturnValue(ok({ user, session: { id: ID } }));
  useSessionStore.setState({ status: 'starting' }, true);
  globalThis.fetch = (async (url: string) => {
    const { status, body } = url.endsWith('/auth/refresh') ? refresh() : session();
    return {
      status,
      ok: status < 400,
      headers: { get: () => null },
      text: async () => JSON.stringify(body),
    };
  }) as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

it('restores the stored login', async () => {
  await startSession();
  expect(current()).toEqual({ status: 'signedIn', user });
  expect(mockSecureStore.get('refresh_token')).toBe('refresh-1');
});

it('goes to sign in without asking the backend when nobody is signed in', async () => {
  mockSecureStore.clear();
  await startSession();
  expect(current()).toEqual({ status: 'signedOut', reason: null, email: null });
  expect(refresh).not.toHaveBeenCalled();
});

it('forgets a login that iOS kept from before the app was deleted', async () => {
  mockKvStore.clear();
  await startSession();
  expect(current().status).toBe('signedOut');
  expect(mockSecureStore.size).toBe(0);

  mockSecureStore.set('refresh_token', 'refresh-0');
  await startSession();
  expect(current().status).toBe('signedIn');
});

it('goes to sign in when the secure store cannot be read', async () => {
  mockStoreIsBroken.current = true;
  await startSession();
  expect(current().status).toBe('signedOut');
});

it('stays signed in offline, and carries on after a retry', async () => {
  refresh.mockImplementation(offline);
  await startSession();
  expect(current()).toEqual({ status: 'offline' });
  expect(mockSecureStore.get('refresh_token')).toBe('refresh-0');

  refresh.mockReturnValue(ok(tokens('1')));
  await startSession();
  expect(current().status).toBe('signedIn');
});

it.each([
  ['the refresh fails', () => refresh.mockReturnValue(fail(500, 'INTERNAL_SERVER_ERROR'))],
  ['there are too many requests', () => refresh.mockReturnValue(fail(429, 'RATE_LIMIT_EXCEEDED'))],
  ['the session check fails', () => session.mockReturnValue(fail(503, 'UPSTREAM_ERROR'))],
  ['the reply is not what we expect', () => session.mockReturnValue(ok({ user: {} }))],
])('keeps the login when %s', async (_name, breakBackend) => {
  breakBackend();
  await startSession();
  expect(current()).toEqual({ status: 'failed' });
  expect(mockSecureStore.has('refresh_token')).toBe(true);
});

it.each([
  [401, 'SESSION_EXPIRED', 'expired', user.email],
  [400, 'INVALID_TOKEN', 'expired', user.email],
  [401, 'SESSION_REVOKED', 'revoked', user.email],
  [403, 'EMAIL_NOT_VERIFIED', 'revoked', user.email],
  [403, 'ACCOUNT_SUSPENDED', 'suspended', user.email],
  [403, 'ACCOUNT_DELETED', 'deleted', null],
])('signs out when the refresh is refused with %i %s', async (status, code, reason, email) => {
  mockSecureStore.set('last_email', user.email);
  queryClient.setQueryData(['workouts'], ['private']);
  refresh.mockReturnValue(fail(status, code));

  await startSession();

  expect(current()).toEqual({ status: 'signedOut', reason, email });
  expect(mockSecureStore.has('refresh_token')).toBe(false);
  expect(queryClient.getQueryData(['workouts'])).toBeUndefined();
});

it('remembers the email after the session ended, also when the app restarts', async () => {
  await startSession();
  expect(mockSecureStore.get('last_email')).toBe(user.email);
  mockSecureStore.delete('refresh_token');

  await startSession();
  expect(current()).toEqual({ status: 'signedOut', reason: null, email: user.email });
});

it('signs in with new tokens, then out again without a trace', async () => {
  mockSecureStore.clear();
  await signIn(tokens('new'));
  expect(current()).toEqual({ status: 'signedIn', user });
  expect(refresh).not.toHaveBeenCalled();

  queryClient.setQueryData(['workouts'], ['private']);
  await signOut();
  expect(current()).toEqual({ status: 'signedOut', reason: null, email: null });
  expect(mockSecureStore.size).toBe(0);
  expect(queryClient.getQueryData(['workouts'])).toBeUndefined();
});

it('keeps a login whose first session check fails', async () => {
  session.mockImplementation(offline);
  await signIn(tokens('new'));
  expect(current()).toEqual({ status: 'offline' });
  expect(mockSecureStore.get('refresh_token')).toBe('refresh-new');
});

it('never gets stuck on launch when the secure store fails halfway', async () => {
  refresh.mockImplementation(() => {
    mockStoreIsBroken.current = true;
    return fail(500, 'INTERNAL_SERVER_ERROR');
  });
  await startSession().catch(() => undefined);
  expect(current()).toEqual({ status: 'failed' });
});

describe('when the app comes back to the front', () => {
  it('notices that the login was ended on another device', async () => {
    await startSession();
    session.mockReturnValue(fail(401, 'SESSION_REVOKED'));
    await resumeSession();
    expect(current()).toEqual({ status: 'signedOut', reason: 'revoked', email: user.email });
  });

  it.each([
    ['offline', offline],
    ['the backend fails', () => fail(500, 'INTERNAL_SERVER_ERROR')],
  ])('changes nothing for a signed-in user when %s', async (_name, reply) => {
    await startSession();
    session.mockImplementation(reply);
    await resumeSession();
    expect(current()).toEqual({ status: 'signedIn', user });
  });

  it('opens the app that was offline on launch', async () => {
    refresh.mockImplementation(offline);
    await startSession();
    refresh.mockReturnValue(ok(tokens('1')));
    await resumeSession();
    expect(current().status).toBe('signedIn');
  });

  it('asks nothing when nobody is signed in', async () => {
    await signOut();
    await resumeSession();
    expect(session).not.toHaveBeenCalled();
  });
});

describe('signing out', () => {
  const askBackend = () => apiClient.post('/auth/logout', {});
  const seen: SessionState[] = [];
  let stopWatching = () => {};

  beforeEach(async () => {
    await startSession();
    seen.length = 0;
    stopWatching = useSessionStore.subscribe((state) => void seen.push(state));
  });
  afterEach(() => stopWatching());

  it.each([
    ['the session was already ended elsewhere', () => fail(401, 'SESSION_REVOKED')],
    ['the account is suspended', () => fail(403, 'ACCOUNT_SUSPENDED')],
    ['the account was deleted', () => fail(403, 'ACCOUNT_DELETED')],
    ['the backend fails', () => fail(500, 'INTERNAL_SERVER_ERROR')],
    ['offline', offline],
  ])('forgets the user without explaining anything when %s', async (_name, reply) => {
    session.mockImplementation(reply);
    await signOut(askBackend).catch(() => undefined);

    expect(seen).toEqual([{ status: 'signedOut', reason: null, email: null }]);
    expect(mockSecureStore.size).toBe(0);
  });
});
