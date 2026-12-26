import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';

import { VerifyEmailScreen } from '../screens/VerifyEmailScreen';

const mockRouter = {
  navigate: jest.fn(),
};
jest.mock('expo-router', () => ({
  get router() {
    return mockRouter;
  },
  useFocusEffect: jest.fn(),
  useNavigationContainerRef: () => ({ getRootState: () => undefined }),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const realFetch = globalThis.fetch;
const mockFetch = jest.fn();
let queryClient: QueryClient;

const reply = (status: number, body: unknown) => ({
  status,
  ok: status < 400,
  headers: { get: () => null },
  text: async () => JSON.stringify(body),
});
const done = reply(200, { success: true, message: 'ok', data: null });
const refuse = (status: number, code: string) =>
  reply(status, { success: false, error: { code, message: 'raw server text' } });

const open = (token: string | null) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <VerifyEmailScreen token={token} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  useSessionStore.setState({ status: 'signedOut', reason: null, email: null }, true);
  mockFetch.mockReset();
  mockRouter.navigate.mockClear();
  globalThis.fetch = mockFetch as typeof fetch;
  queryClient = new QueryClient();
});
afterEach(() => {
  queryClient.clear();
  globalThis.fetch = realFetch;
});

it('verifies the token from the link once, then offers sign in', async () => {
  let finish: (value: unknown) => void = () => undefined;
  mockFetch.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await open('t1');
  expect(screen.getByText('Verifying your email')).toBeOnTheScreen();

  finish(done);

  expect(await screen.findByText('Email verified')).toBeOnTheScreen();
  expect(mockFetch).toHaveBeenCalledTimes(1);
  const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(url).toMatch(/\/v1\/auth\/verify-email$/);
  expect(JSON.parse(options.body as string)).toEqual({ token: 't1' });
  await press('Sign in');
  expect(mockRouter.navigate).toHaveBeenCalledWith('/login');
});

it('treats a link without a token as dead, without asking the backend', async () => {
  await open(null);
  expect(screen.getByText('This link no longer works')).toBeOnTheScreen();
  expect(mockFetch).not.toHaveBeenCalled();
});

it('sends a new link after a dead one', async () => {
  mockFetch.mockResolvedValueOnce(refuse(400, 'TOKEN_ALREADY_USED')).mockResolvedValueOnce(done);
  await open('old');
  await fireEvent.changeText(await screen.findByLabelText('Email'), 'Maya@Example.com');
  await press('Send a new link');

  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
  expect(screen.getByText('maya@example.com')).toBeOnTheScreen();
  await press('Change email');
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
});

it('can try the same link again when offline', async () => {
  mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
  mockFetch.mockResolvedValueOnce(done);
  await open('t1');
  expect(await screen.findByText('You’re offline')).toBeOnTheScreen();

  await press('Try again');

  expect(await screen.findByText('Email verified')).toBeOnTheScreen();
});

it('offers no new link to a suspended account', async () => {
  mockFetch.mockResolvedValue(refuse(403, 'ACCOUNT_SUSPENDED'));
  await open('t1');
  expect(await screen.findByText('Your account is suspended')).toBeOnTheScreen();
  expect(screen.queryByText('Send a new link')).toBeNull();
});
