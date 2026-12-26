import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CheckEmail } from '../components/CheckEmail';
import { useResendVerification } from '../hooks/useResendVerification';
import { errorText } from './errorText';

jest.mock('expo-router', () => ({
  router: {},
  useFocusEffect: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));
jest.mock('expo-linking', () => ({ openURL: jest.fn() }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const SENT = 'New link sent. The old link no longer works.';
const SPAM_HINT = 'Can’t find it? Check your spam folder.';
const realFetch = globalThis.fetch;
const mockFetch = jest.fn();
let queryClient: QueryClient;

const reply = (status: number, body: unknown, retryAfter: string | null = null) => ({
  status,
  ok: status < 400,
  headers: { get: (name: string) => (name === 'retry-after' ? retryAfter : null) },
  text: async () => JSON.stringify(body),
});
const sent = reply(200, { success: true, message: 'ok', data: null });
function Subject() {
  const request = useResendVerification();
  return (
    <CheckEmail
      kind="verification"
      email="maya@example.com"
      request={request}
      onChangeEmail={jest.fn()}
    />
  );
}
const button = (name: string) => screen.getByRole('button', { name });
const wait = (seconds: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(seconds * 1000);
  });
async function sendNewLink(): Promise<void> {
  await fireEvent.press(button('Send a new link'));
  await wait(0);
}

beforeEach(async () => {
  jest.useFakeTimers();
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
  queryClient = new QueryClient();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <Subject />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
});
afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
  globalThis.fetch = realFetch;
});

it('sends a new link, then makes the user wait 30 seconds', async () => {
  mockFetch.mockResolvedValue(sent);
  await sendNewLink();

  expect(screen.getByText(SENT)).toBeOnTheScreen();
  expect(button('Send again in 0:30')).toBeDisabled();
  await wait(29);
  expect(button('Send again in 0:01')).toBeDisabled();
  await wait(1);
  expect(button('Send a new link')).toBeEnabled();
  const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(JSON.parse(options.body as string)).toEqual({ email: 'maya@example.com' });
});

it('stays blocked for as long as the backend says', async () => {
  const refused = { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'raw' } };
  mockFetch.mockResolvedValue(reply(429, refused, '120'));
  await sendNewLink();

  expect(screen.getByText(errorText('tooManyLinks'))).toBeOnTheScreen();
  expect(screen.queryByText(SPAM_HINT)).toBeNull();
  await wait(119);
  expect(button('Send a new link')).toBeDisabled();
  await wait(1);
  expect(button('Send a new link')).toBeEnabled();
  expect(screen.queryByText(errorText('tooManyLinks'))).toBeNull();
});

it('can try again at once when offline', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'));
  await sendNewLink();

  expect(screen.getByText(errorText('offline'))).toBeOnTheScreen();
  expect(button('Send a new link')).toBeEnabled();
});

it('sends one link for a double tap', async () => {
  mockFetch.mockResolvedValue(sent);
  // Both taps land before the button has re-rendered as disabled.
  const { onClick } = button('Send a new link').props;
  await act(async () => {
    onClick({ stopPropagation: jest.fn() });
    onClick({ stopPropagation: jest.fn() });
  });
  await wait(0);
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it('says so when there is no email app', async () => {
  jest.mocked(Linking.openURL).mockRejectedValue(new Error('No app'));
  await fireEvent.press(button('Open email app'));
  await wait(0);
  expect(screen.getByText(errorText('noEmailApp'))).toBeOnTheScreen();
});
