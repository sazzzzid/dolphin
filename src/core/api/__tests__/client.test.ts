import { setSessionEndedListener } from '@/core/auth/refresh';
import { clearTokens, getRefreshToken, saveTokens } from '@/core/auth/tokens';

import { z } from 'zod';

import { apiClient } from '../client';
import { syncServerClock } from '../serverClock';

const mockSecureStore = new Map<string, string>();
const mockStoreIsBroken = { current: false };

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  getItemAsync: async (key: string) => mockSecureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (mockStoreIsBroken.current) throw new Error('keystore unavailable');
    mockSecureStore.set(key, value);
  },
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));

type Reply = { status: number; body: unknown; date?: string };

const NOW = new Date('2026-12-24T10:00:00.000Z');
const ok = (data: unknown): Reply => ({
  status: 200,
  body: { success: true, message: 'ok', data },
});
const fail = (status: number, code: string): Reply => ({
  status,
  body: { success: false, error: { code, message: code } },
});
const inMinutes = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000).toISOString();
const pair = (id: string, minutes = 15) => ({
  accessToken: `access-${id}`,
  refreshToken: `refresh-${id}`,
  accessTokenExpiresAt: inMinutes(minutes),
});

type Sent = { url: string; method: string; headers: Record<string, string>; body: unknown };

const api = jest.fn<Reply, [Sent]>();
const refresh = jest.fn<Reply, [Sent]>();
const offline = () => {
  throw new TypeError('Network request failed');
};

const fakeFetch = async (url: string, options: RequestInit): Promise<Response> => {
  const sent: Sent = {
    url,
    method: String(options.method),
    headers: options.headers as Record<string, string>,
    body: options.body,
  };
  const reply = url.endsWith('/auth/refresh') ? refresh(sent) : api(sent);
  const text = typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body);
  return {
    status: reply.status,
    ok: reply.status < 400,
    headers: { get: () => reply.date ?? null },
    text: async () => text,
  } as unknown as Response;
};
const realFetch = globalThis.fetch;

const onSessionEnded = jest.fn();
const authHeader = (call: number) => api.mock.calls[call]?.[0].headers.Authorization;

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  api.mockReset();
  refresh.mockReset();
  onSessionEnded.mockReset();
  mockStoreIsBroken.current = false;
  syncServerClock(NOW.toUTCString());
  globalThis.fetch = fakeFetch as typeof fetch;
  setSessionEndedListener(onSessionEnded);
  await clearTokens();
});

afterEach(() => {
  jest.useRealTimers();
  globalThis.fetch = realFetch;
});

it('sends the token and unwraps data', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(ok({ id: 7 }));

  const thing = await apiClient.get('/things', { schema: z.object({ id: z.number() }) });

  expect(thing).toEqual({ id: 7 });
  expect(authHeader(0)).toBe('Bearer access-1');
  expect(refresh).not.toHaveBeenCalled();
});

it('refreshes first when the access token is about to expire', async () => {
  await saveTokens(pair('1', 0.5));
  refresh.mockReturnValue(ok(pair('2')));
  api.mockReturnValue(ok(null));

  await apiClient.get('/things');

  expect(authHeader(0)).toBe('Bearer access-2');
  expect(await getRefreshToken()).toBe('refresh-2');
});

it('treats SESSION_EXPIRED as an expired access token: refreshes and repeats the request once', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValueOnce(fail(401, 'SESSION_EXPIRED')).mockReturnValueOnce(ok('done'));
  refresh.mockReturnValue(ok(pair('2')));

  const result = await apiClient.post('/things', { name: 'a' }, { schema: z.string() });

  expect(result).toBe('done');
  expect(authHeader(1)).toBe('Bearer access-2');
  expect(JSON.parse(api.mock.calls[1]?.[0].body as string)).toEqual({ name: 'a' });
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it('shares one refresh between requests that fail together', async () => {
  await saveTokens(pair('1'));
  api.mockImplementation((sent) =>
    sent.headers.Authorization === 'Bearer access-1' ? fail(401, 'SESSION_EXPIRED') : ok('done'),
  );
  refresh.mockReturnValue(ok(pair('2')));

  await Promise.all([apiClient.get('/a'), apiClient.get('/b'), apiClient.get('/c')]);

  expect(refresh).toHaveBeenCalledTimes(1);
});

it('does not loop when the repeated request also fails', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(fail(401, 'INVALID_TOKEN'));
  refresh.mockReturnValue(ok(pair('2')));

  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  expect(api).toHaveBeenCalledTimes(2);
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('keeps the session when the refresh fails offline, after one immediate retry', async () => {
  await saveTokens(pair('1', 0));
  refresh.mockImplementation(offline);

  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'NETWORK' });
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(await getRefreshToken()).toBe('refresh-1');
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it.each([
  [500, 'INTERNAL_SERVER_ERROR'],
  [429, 'RATE_LIMIT_EXCEEDED'],
])('keeps the session when the refresh returns %i', async (status, code) => {
  await saveTokens(pair('1', 0));
  refresh.mockReturnValue(fail(status, code));

  await expect(apiClient.get('/things')).rejects.toBeDefined();
  expect(await getRefreshToken()).toBe('refresh-1');
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it.each([
  [401, 'SESSION_EXPIRED'],
  [401, 'SESSION_REVOKED'],
  [400, 'INVALID_TOKEN'],
  [403, 'ACCOUNT_SUSPENDED'],
])('ends the session when the refresh is rejected with %i %s', async (status, code) => {
  await saveTokens(pair('1', 0));
  refresh.mockReturnValue(fail(status, code));

  await expect(apiClient.get('/things')).rejects.toBeDefined();
  expect(await getRefreshToken()).toBeNull();
  expect(onSessionEnded).toHaveBeenCalledTimes(1);
});

it('does not sign the user back in when they log out during a refresh', async () => {
  await saveTokens(pair('1', 0));
  refresh.mockImplementation(() => {
    mockSecureStore.clear();
    return ok(pair('2'));
  });

  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(await getRefreshToken()).toBeNull();
});

it('ends the session when the refreshed token cannot be stored', async () => {
  await saveTokens(pair('1', 0));
  refresh.mockReturnValue(ok(pair('2')));
  mockStoreIsBroken.current = true;

  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  expect(await getRefreshToken()).toBeNull();
  expect(onSessionEnded).toHaveBeenCalledTimes(1);
});

it('never refreshes on a wrong password', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(fail(401, 'INVALID_CREDENTIALS'));

  await expect(apiClient.post('/auth/login', {}, { isPublic: true })).rejects.toMatchObject({
    options: { serverCode: 'INVALID_CREDENTIALS' },
  });
  expect(authHeader(0)).toBeFalsy();
  expect(refresh).not.toHaveBeenCalled();
});

it('does not refresh every time when the phone clock is wrong', async () => {
  // The server's clock is 1 hour behind this phone, so the expiry already looks past.
  const serverNow = new Date(NOW.getTime() - 3_600_000);
  syncServerClock(serverNow.toUTCString());
  await saveTokens(pair('1', -45));
  api.mockReturnValue(ok(null));

  await apiClient.get('/things');
  expect(refresh).not.toHaveBeenCalled();
});

it('rejects an unexpected success body as CONTRACT', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue({ status: 200, body: '<html>' });
  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'CONTRACT' });
});

it('always sends requests to our own backend', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(ok(null));
  await apiClient.get('/https://evil.example/steal');
  expect(api.mock.calls[0]?.[0].url).toMatch(/^http:\/\/localhost:3000\/v1\//);
});

it('fails with NETWORK when offline', async () => {
  await saveTokens(pair('1'));
  api.mockImplementation(offline);
  await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'NETWORK' });
});

describe('a request that never answers', () => {
  beforeEach(async () => {
    await saveTokens(pair('1'));
    globalThis.fetch = ((_url: string, { signal }: RequestInit) =>
      new Promise((_resolve, reject) => {
        const abort = () => reject(new Error('Aborted'));
        if (signal?.aborted) abort();
        signal?.addEventListener('abort', abort);
      })) as typeof fetch;
  });

  it('fails with TIMEOUT', async () => {
    const result = expect(apiClient.get('/slow')).rejects.toMatchObject({ code: 'TIMEOUT' });
    await jest.advanceTimersByTimeAsync(15_000);
    await result;
  });

  it('fails with CANCELLED when the caller cancels', async () => {
    const controller = new AbortController();
    const result = expect(
      apiClient.get('/slow', { signal: controller.signal }),
    ).rejects.toMatchObject({ code: 'CANCELLED' });
    controller.abort();
    await result;
  });
});

it.each([
  ['get', () => apiClient.get('/x'), 'GET'],
  ['post', () => apiClient.post('/x', {}), 'POST'],
  ['put', () => apiClient.put('/x', {}), 'PUT'],
  ['patch', () => apiClient.patch('/x', {}), 'PATCH'],
  ['delete', () => apiClient.delete('/x'), 'DELETE'],
])('%s uses the right method and accepts an empty 204 reply', async (_name, call, method) => {
  await saveTokens(pair('1'));
  api.mockReturnValue({ status: 204, body: '' });

  await expect(call()).resolves.toBeUndefined();
  expect(api.mock.calls[0]?.[0].method).toBe(method);
});

it('rejects data that does not match the schema as CONTRACT', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(ok({ id: 'not a number' }));
  await expect(
    apiClient.get('/things', { schema: z.object({ id: z.number() }) }),
  ).rejects.toMatchObject({ code: 'CONTRACT' });
});

it('sends JSON for objects and leaves file uploads alone', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(ok(null));
  const form = new FormData();
  form.append('name', 'photo');

  await apiClient.post('/things', { a: 1 });
  await apiClient.post('/upload', form);

  expect(api.mock.calls[0]?.[0].headers['Content-Type']).toBe('application/json');
  expect(api.mock.calls[1]?.[0].body).toBe(form);
  expect(api.mock.calls[1]?.[0].headers['Content-Type']).toBeUndefined();
});

it('encodes query params and repeats arrays', async () => {
  await saveTokens(pair('1'));
  api.mockReturnValue(ok(null));
  await apiClient.get('/things', { params: { q: 'a&b', tag: ['x', 'y'], none: undefined } });
  expect(api.mock.calls[0]?.[0].url).toMatch(/\?q=a%26b&tag=x&tag=y$/);
});

describe('a late reply about a login that is already gone', () => {
  it('does not sign out the next user when a request is refused', async () => {
    await saveTokens(pair('first'));
    api.mockImplementation(() => {
      void saveTokens(pair('second'));
      return fail(401, 'SESSION_REVOKED');
    });

    await expect(apiClient.get('/things')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(await getRefreshToken()).toBe('refresh-second');
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('does not sign out the next user when a refresh is refused', async () => {
    await saveTokens(pair('first', 0));
    refresh.mockImplementation(() => {
      void saveTokens(pair('second'));
      return fail(401, 'SESSION_REVOKED');
    });

    await expect(apiClient.get('/things')).rejects.toBeDefined();
    expect(await getRefreshToken()).toBe('refresh-second');
    expect(onSessionEnded).not.toHaveBeenCalled();
  });
});
