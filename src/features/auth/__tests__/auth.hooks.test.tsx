import type { ReactElement, ReactNode } from 'react';

import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { signIn, signOut } from '@/core/auth';

import * as fetchers from '../fetchers/auth.fetchers';
import { useLogin } from '../hooks/useLogin';
import { useLogout } from '../hooks/useLogout';
import { useLogoutAll } from '../hooks/useLogoutAll';

jest.mock('../fetchers/auth.fetchers');
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: `1.0.0-${'x'.repeat(40)}` } },
}));
jest.mock('@/core/auth', () => ({ signIn: jest.fn(), signOut: jest.fn() }));
const mocked = jest.mocked(fetchers);

// Query reports results a moment later by default, which is after `act` has finished.
notifyManager.setScheduler(queueMicrotask);

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => queryClient.clear());

const credentials = { email: 'a@example.com', password: 'twelve chars!' };

it('useLogin leaves no password or tokens in the cache after the screen closes', async () => {
  mocked.login.mockResolvedValue({ accessToken: 'secret' } as Awaited<
    ReturnType<typeof fetchers.login>
  >);
  const { result, unmount } = await renderHook(() => useLogin(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync(credentials);
  });
  await unmount();

  await waitFor(() => expect(queryClient.getMutationCache().getAll()).toHaveLength(0));
});

it('useLogout tells the backend as part of signing out', async () => {
  const { result } = await renderHook(() => useLogout(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync();
  });

  expect(signOut).toHaveBeenCalledWith(mocked.logout);
});

it('useLogoutAll forgets the user here after every device was signed out', async () => {
  mocked.logoutAll.mockResolvedValue(undefined);
  const { result } = await renderHook(() => useLogoutAll(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync();
  });

  expect(signOut).toHaveBeenCalledTimes(1);
});

it('useLogin hands the tokens to the session', async () => {
  const tokens = { accessToken: 'secret' } as Awaited<ReturnType<typeof fetchers.login>>;
  mocked.login.mockResolvedValue(tokens);
  const { result } = await renderHook(() => useLogin(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync(credentials);
  });

  expect(signIn).toHaveBeenCalledWith(tokens);
  expect(mocked.login).toHaveBeenCalledWith(expect.objectContaining(credentials));
});

it('useLogoutAll keeps the user signed in when the request fails', async () => {
  mocked.logoutAll.mockRejectedValue(new Error('offline'));
  const { result } = await renderHook(() => useLogoutAll(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync().catch(() => undefined);
  });

  expect(signOut).not.toHaveBeenCalled();
});

it('useLogin still signs in when the app version is longer than the backend allows', async () => {
  mocked.login.mockResolvedValue({} as Awaited<ReturnType<typeof fetchers.login>>);
  const { result } = await renderHook(() => useLogin(), { wrapper });

  await act(async () => {
    await result.current.mutateAsync(credentials);
  });

  expect(mocked.login.mock.calls[0]?.[0].device?.appVersion).toHaveLength(32);
});
