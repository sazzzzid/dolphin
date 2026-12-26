import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { Keyboard } from 'react-native';

import { SafeAreaProvider } from 'react-native-safe-area-context';

import { type SessionEndReason, useSessionStore } from '@/core/auth';
import { env } from '@/core/config';

import { LoginScreen } from '../screens/LoginScreen';
import { errorText } from './errorText';

const mockSecureStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockSecureStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));
jest.mock('expo-sqlite/kv-store', () => ({}));
jest.mock('expo-linking', () => ({ openURL: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useFocusEffect: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const ID = '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f';
const PASSWORD = ' twelve chars ';
const realFetch = globalThis.fetch;
const mockFetch = jest.fn();
let queryClient: QueryClient;

const reply = (status: number, body: unknown, retryAfter: string | null = null) => ({
  status,
  ok: status < 400,
  headers: { get: (name: string) => (name === 'retry-after' ? retryAfter : null) },
  text: async () => JSON.stringify(body),
});
const ok = (data: unknown) => reply(200, { success: true, message: 'ok', data });
const refuse = (status: number, code: string, retryAfter?: string) =>
  reply(status, { success: false, error: { code, message: 'raw server text' } }, retryAfter);

async function open(
  reason: SessionEndReason | null = null,
  email: string | null = null,
): Promise<void> {
  useSessionStore.setState({ status: 'signedOut', reason, email }, true);
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <LoginScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}
const wait = (seconds: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(seconds * 1000);
  });
async function submit(password = PASSWORD): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('Email'), ' Maya@Example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
}

beforeEach(() => {
  mockSecureStore.clear();
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
  queryClient = new QueryClient();
});
afterEach(() => {
  queryClient.clear();
  globalThis.fetch = realFetch;
});

it('signs in and stores only the refresh token and the email', async () => {
  const expiresAt = new Date(Date.now() + 900_000).toISOString();
  mockFetch
    .mockResolvedValueOnce(
      ok({
        tokenType: 'Bearer',
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        accessTokenExpiresAt: expiresAt,
        refreshTokenExpiresAt: expiresAt,
        sessionId: ID,
      }),
    )
    .mockResolvedValueOnce(ok({ user: { id: ID, email: 'maya@example.com' } }));
  await open();
  await submit();

  await waitFor(() => expect(useSessionStore.getState().status).toBe('signedIn'));
  const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(JSON.parse(options.body as string)).toMatchObject({
    email: 'maya@example.com',
    password: PASSWORD,
    device: { platform: 'ios' },
  });
  expect([...mockSecureStore.values()]).toEqual(['refresh-1', 'maya@example.com']);
});

it('says the same for a wrong password and one that is too short to be right', async () => {
  mockFetch.mockResolvedValue(refuse(401, 'INVALID_CREDENTIALS'));
  await open();
  await submit();
  expect(await screen.findByText(errorText('invalidLogin'))).toBeOnTheScreen();
  expect(screen.getByLabelText('Password').props.value).toBe('');

  await submit('short');
  expect(await screen.findByText(errorText('invalidLogin'))).toBeOnTheScreen();
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it('asks for both fields', async () => {
  await open();
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText(errorText('emailInvalid'))).toBeOnTheScreen();
  expect(screen.getByText(errorText('passwordMissing'))).toBeOnTheScreen();
});

it('sends an unverified user a new link, and back with the email filled in', async () => {
  mockFetch
    .mockResolvedValueOnce(refuse(403, 'EMAIL_NOT_VERIFIED'))
    .mockResolvedValueOnce(ok(null));
  await open();
  await submit();
  expect(await screen.findByText('Verify your email first')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Send a new link' }));

  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
  expect(screen.getByText('New link sent. The old link no longer works.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Send again in 0:30' })).toBeDisabled();

  await fireEvent.press(screen.getByRole('link', { name: 'Back to sign in' }));
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
});

it('keeps the password during a lockout, and tidies up when the timer ends', async () => {
  jest.useFakeTimers();
  mockFetch.mockResolvedValue(refuse(429, 'RATE_LIMIT_EXCEEDED', '872'));
  await open();
  await submit();
  await wait(0);
  expect(screen.getByText(errorText('lockedOut'))).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Try again in 14:32' })).toBeDisabled();
  expect(screen.getByLabelText('Password').props.value).toBe(PASSWORD);

  await wait(872);
  expect(screen.queryByText(errorText('lockedOut'))).toBeNull();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  jest.useRealTimers();
});

it('lets the user try again when the backend does not say how long to wait', async () => {
  mockFetch.mockResolvedValue(refuse(429, 'RATE_LIMIT_EXCEEDED'));
  await open();
  await submit();
  expect(await screen.findByText(errorText('rateLimited'))).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  expect(screen.getByLabelText('Password').props.value).toBe(PASSWORD);
});

it.each([
  ['offline', () => mockFetch.mockRejectedValue(new TypeError('x')), 'offlineForm', 'Try again'],
  [
    'a server error',
    () => mockFetch.mockResolvedValue(refuse(500, 'INTERNAL_SERVER_ERROR')),
    'server',
    'Sign in',
  ],
] as const)('%s: keeps the password', async (_name, breakBackend, message, button) => {
  breakBackend();
  await open();
  await submit();
  expect(await screen.findByText(errorText(message))).toBeOnTheScreen();
  expect(screen.getByLabelText('Password').props.value).toBe(PASSWORD);
  expect(screen.getByRole('button', { name: button })).toBeEnabled();
});

it('makes room while the keyboard is open', async () => {
  const listeners: Record<string, () => void> = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, listener) => {
    const previous = listeners[event];
    listeners[event] = () => {
      previous?.();
      (listener as () => void)();
    };
    return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
  });
  await open();
  expect(screen.getByLabelText('FitMyFeat')).toBeOnTheScreen();

  await act(async () => listeners.keyboardWillShow?.());
  expect(screen.queryByLabelText('FitMyFeat')).toBeNull();
  expect(screen.queryByText('Create account')).toBeNull();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeOnTheScreen();

  await act(async () => listeners.keyboardWillHide?.());
  expect(screen.getByLabelText('FitMyFeat')).toBeOnTheScreen();
  expect(screen.getByText('Create account')).toBeOnTheScreen();
  jest.restoreAllMocks();
});

it.each([
  ['expired', errorText('sessionExpired')],
  ['revoked', errorText('sessionRevoked')],
] as const)('%s: says why once, and only asks for the password', async (reason, text) => {
  await open(reason, 'maya@example.com');
  expect(screen.getByText(text)).toBeOnTheScreen();
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
  expect(screen.getByLabelText('Password').props.autoFocus).toBe(true);
  expect(useSessionStore.getState()).toMatchObject({ status: 'signedOut', reason: null });
});

it('offers support to a suspended account when there is an address', async () => {
  await open('suspended');
  expect(screen.getByText('Your account is suspended')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Contact support' })).toBeNull();

  env.EXPO_PUBLIC_SUPPORT_EMAIL = 'help@example.com';
  await screen.unmount();
  await open('suspended');
  await fireEvent.press(screen.getByRole('button', { name: 'Contact support' }));
  expect(Linking.openURL).toHaveBeenCalledWith('mailto:help@example.com');
  env.EXPO_PUBLIC_SUPPORT_EMAIL = undefined;
});

it('offers a deleted account no way to continue', async () => {
  await open('deleted');
  expect(screen.getByText('This account was deleted')).toBeOnTheScreen();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});
