import { AppState } from 'react-native';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { signOut, useSessionStore } from '@/core/auth';
import { saveTokens } from '@/core/auth/tokens';
import { queryClient } from '@/core/query';

import { ProfileProvider } from '../components/ProfileProvider';
import { useProfile } from '../hooks/useProfile';
import { useProfileLoading } from '../hooks/useProfileLoading';
import { emptyReply } from './profileReply';

const mockPhone = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockPhone.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockPhone.set(key, value),
  deleteItemAsync: async (key: string) => void mockPhone.delete(key),
}));
jest.mock('expo-sqlite/kv-store', () => ({}));

type Call = {
  method: string;
  body: unknown;
  reply: (status: number, body: unknown) => void;
  drop: () => void;
};
let calls: Call[] = [];
const realFetch = globalThis.fetch;
const signIn = (id: string) =>
  useSessionStore.setState({ status: 'signedIn', user: { id, email: `${id}@example.com` } }, true);
const onPhone = () => JSON.parse(mockPhone.get('profile_answers') ?? 'null');
const last = (method: string): Call => {
  const call = calls.filter((each) => each.method === method).at(-1);
  if (!call) throw new Error(`No ${method}`);
  return call;
};
const count = (method: string) => calls.filter((call) => call.method === method).length;
/** Lets the phone's storage and React Query finish. Both take a few turns. */
const settle = async () => {
  for (let turn = 0; turn < 4; turn += 1)
    await new Promise<void>((resolve) => setTimeout(() => resolve(), 0));
};
const run = (action: () => unknown): Promise<void> =>
  act(async () => {
    await action();
    await settle();
  });
const answer = (method: string, data: object) =>
  run(() => last(method).reply(200, { success: true, data: { ...emptyReply, ...data } }));

const TOKENS = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
};
let comeToFront = () => {};

async function open() {
  const view = await renderHook(() => ({ ...useProfile(), ...useProfileLoading() }), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        <ProfileProvider>{children}</ProfileProvider>
      </QueryClientProvider>
    ),
  });
  return view.result;
}

beforeEach(async () => {
  calls = [];
  mockPhone.clear();
  await saveTokens(TOKENS);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    comeToFront = () => listener('active');
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  globalThis.fetch = jest.fn(
    (_url: string, { method, body }: { method: string; body?: string }) =>
      new Promise((resolve, reject) => {
        calls.push({
          method,
          body: body === undefined ? undefined : JSON.parse(body),
          drop: () => reject(new TypeError('Network request failed')),
          reply: (status, reply) =>
            resolve({
              status,
              ok: status < 400,
              headers: { get: () => null },
              text: async () => JSON.stringify(reply),
            }),
        });
      }),
  ) as unknown as typeof fetch;
  signIn('maya');
});
afterEach(async () => {
  await run(() => {
    useSessionStore.setState({ status: 'signedOut', reason: null, email: null }, true);
    queryClient.clear();
  });
  jest.restoreAllMocks();
  globalThis.fetch = realFetch;
});

it('is ready with the answers of the backend', async () => {
  const result = await open();
  expect(result.current.status).toBe('loading');
  expect(result.current.getStart()).toBeNull();
  await answer('GET', { name: 'Maya', goal: 'stay_fit' });
  expect(result.current.status).toBe('ready');
  expect(result.current.answers).toMatchObject({ name: 'Maya', goal: 'stayFit' });
  expect(result.current.getStart()).toEqual({ page: 'setup', step: 'birth-date' });
  expect(count('PATCH')).toBe(0);
});

it('puts the answers on the phone on top, uploads them and removes them', async () => {
  mockPhone.set(
    'profile_answers',
    JSON.stringify({ userId: 'maya', answers: { goal: 'stayFit', health: ['lowerBack'] } }),
  );
  const result = await open();
  await answer('GET', { name: 'Maya', goal: 'lose_fat' });
  expect(result.current.answers).toMatchObject({ name: 'Maya', goal: 'stayFit' });
  expect(last('PATCH').body).toEqual({ goal: 'stay_fit', health: ['lower_back'] });
  await answer('PATCH', { name: 'Maya', goal: 'stay_fit', health: ['lower_back'] });
  await waitFor(() => expect(onPhone()).toBeNull());
  expect(result.current.answers).toMatchObject({ goal: 'stayFit', health: ['lowerBack'] });
  expect(result.current.saveState).toBe('saved');
});

it('never shows an old answer, whatever arrives in between', async () => {
  const result = await open();
  await answer('GET', { name: 'Maya' });
  const seen: (string | undefined)[] = [];
  await run(() => void result.current.save({ name: 'Zoe' }));
  // A read that started before the save, and whose reply comes after it.
  await run(() => void queryClient.invalidateQueries());
  expect(count('GET')).toBe(2);
  const lateRead = last('GET');
  seen.push(result.current.answers.name);
  await answer('PATCH', { name: 'Zoe' });
  seen.push(result.current.answers.name);
  await run(() => lateRead.reply(200, { success: true, data: { ...emptyReply, name: 'Maya' } }));
  seen.push(result.current.answers.name);
  expect(seen).toEqual(['Zoe', 'Zoe', 'Zoe']);
});

it('tries again when the app comes to the front', async () => {
  const result = await open();
  await answer('GET', {});
  await run(() => void result.current.save({ name: 'Maya' }));
  await run(() => last('PATCH').drop());
  expect(result.current.saveState).toBe('failed');
  await waitFor(() => expect(onPhone()).toEqual({ userId: 'maya', answers: { name: 'Maya' } }));
  await run(() => comeToFront());
  expect(count('PATCH')).toBe(2);
  await answer('PATCH', { name: 'Maya' });
  expect(result.current.saveState).toBe('saved');
});

it('says which question to ask again, and loads the profile again', async () => {
  const result = await open();
  await answer('GET', {});
  await run(() => void result.current.save({ birthDate: '2020-01-01' }));
  await run(() =>
    last('PATCH').reply(422, {
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'x', fields: { birthDate: 'x' } },
    }),
  );
  expect(result.current.refusedStep).toBe('birth-date');
  expect(result.current.answers.birthDate).toBeUndefined();
  expect(count('GET')).toBe(2);
});

it.each([
  ['offline', (call: Call) => call.drop(), 2],
  ['failed', (call: Call) => call.reply(404, {}), 1],
] as const)('%s: stops, and loads again when asked to', async (status, fail, tries) => {
  const result = await open();
  await run(() => fail(last('GET')));
  // The second try comes after a second.
  if (tries > 1) {
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(count('GET')).toBe(tries), { timeout: 2_000 });
    await run(() => fail(last('GET')));
  }
  expect(count('GET')).toBe(tries);
  expect(result.current.status).toBe(status);
  expect(result.current.getStart()).toBeNull();

  await run(() => result.current.reload());
  expect(result.current.status).toBe('loading');
  await answer('GET', { name: 'Maya' });
  expect(result.current.status).toBe('ready');
});

it('does not wait behind the logo when there are too many requests', async () => {
  const result = await open();
  await run(() => last('GET').reply(429, {}));
  expect(result.current.status).toBe('failed');
  expect(count('GET')).toBe(1);
});

it('keeps the page when a later read fails', async () => {
  const result = await open();
  await answer('GET', { name: 'Maya' });
  await run(() => void queryClient.invalidateQueries());
  await run(() => last('GET').reply(500, {}));
  expect(result.current.status).toBe('ready');
  expect(result.current.answers.name).toBe('Maya');
});

describe('signing out', () => {
  it('during a save leaves nothing, also when the reply comes later', async () => {
    const result = await open();
    await answer('GET', { name: 'Maya' });
    await run(() => void result.current.save({ health: ['knee'] }));
    const lateSave = last('PATCH');
    await run(() => signOut());
    expect(result.current.status).toBe('signedOut');
    await run(() =>
      lateSave.reply(200, { success: true, data: { ...emptyReply, health: ['knee'] } }),
    );
    expect(result.current.answers).toEqual({});
    expect(mockPhone.size).toBe(0);
    expect(
      queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.state.data),
    ).toEqual([]);
  });

  it('removes a write that was on its way', async () => {
    const result = await open();
    await answer('GET', {});
    await run(async () => {
      const leaving = signOut();
      result.current.save({ health: ['knee'] });
      await leaving;
    });
    await run(() => {});
    expect(onPhone()).toBeNull();
  });

  it('never shows the old profile to the next user', async () => {
    const result = await open();
    await answer('GET', { name: 'Maya', health: ['knee'] });
    await run(() => void result.current.save({ name: 'Maya Rao' }));
    await run(() => signOut());
    await saveTokens(TOKENS);
    await run(() => signIn('zoe'));
    expect(result.current.status).toBe('loading');
    expect(result.current.answers).toEqual({});
    await answer('GET', { name: 'Zoe' });
    expect(result.current.answers).toMatchObject({ name: 'Zoe' });
    expect(result.current.answers.health).toBeUndefined();
    expect(count('PATCH')).toBe(1);
  });

  it('by the backend keeps unsaved answers for the same user, but not for another', async () => {
    const result = await open();
    await answer('GET', {});
    await run(() => void result.current.save({ name: 'Maya' }));
    await run(() =>
      useSessionStore.setState({ status: 'signedOut', reason: 'expired', email: null }, true),
    );
    expect(onPhone()).toEqual({ userId: 'maya', answers: { name: 'Maya' } });

    await run(() => signIn('zoe'));
    await answer('GET', {});
    await waitFor(() => expect(onPhone()).toBeNull());
    expect(result.current.answers.name).toBeUndefined();
  });
});
