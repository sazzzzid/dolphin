import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RegisterScreen } from '../screens/RegisterScreen';
import { errorText } from './errorText';

jest.mock('expo-router', () => ({
  router: {},
  useFocusEffect: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const PASSWORD = ' twelve chars ';
const realFetch = globalThis.fetch;
const mockFetch = jest.fn();
let queryClient: QueryClient;

const reply = (status: number, body: unknown) => ({
  status,
  ok: status < 400,
  headers: { get: () => null },
  text: async () => JSON.stringify(body),
});
const refuse = (status: number, code: string, fields?: Record<string, string>) =>
  reply(status, { success: false, error: { code, message: 'raw server text', fields } });
const created = reply(201, {
  success: true,
  message: 'ok',
  data: {
    userId: '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f',
    email: 'maya@example.com',
    emailVerified: false,
  },
});

const pressCreate = () => fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
async function fillAndSubmit(email = 'maya@example.com', password = PASSWORD): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await pressCreate();
}

beforeEach(async () => {
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
  queryClient = new QueryClient();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <RegisterScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
});
afterEach(() => {
  queryClient.clear();
  globalThis.fetch = realFetch;
});

it('registers, then asks the user to check their email', async () => {
  mockFetch.mockResolvedValue(created);
  await fillAndSubmit('  Maya@Example.com ');

  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
  const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
  expect(url).toMatch(/\/v1\/auth\/register$/);
  expect(JSON.parse(options.body as string)).toEqual({
    email: 'maya@example.com',
    password: PASSWORD,
  });
});

it('shows errors under empty fields and sends nothing', async () => {
  await pressCreate();

  expect(await screen.findByText(errorText('emailInvalid'))).toBeOnTheScreen();
  expect(screen.getByText(errorText('passwordLength'))).toBeOnTheScreen();
  expect(mockFetch).not.toHaveBeenCalled();
});

it.each([
  ['a taken email', refuse(409, 'EMAIL_ALREADY_EXISTS'), errorText('emailTaken')],
  [
    'a rejected password',
    refuse(422, 'VALIDATION_ERROR', { password: 'raw server text' }),
    errorText('passwordLength'),
  ],
  ['too many attempts', refuse(429, 'RATE_LIMIT_EXCEEDED'), errorText('rateLimited')],
  ['a server failure', refuse(500, 'INTERNAL_SERVER_ERROR'), errorText('server')],
])('explains %s in our own words', async (_name, response, message) => {
  mockFetch.mockResolvedValue(response);
  await fillAndSubmit();

  expect(await screen.findByText(message)).toBeOnTheScreen();
  expect(screen.queryByText('raw server text')).toBeNull();
});

it('keeps everything typed when offline, and sends it again', async () => {
  mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
  mockFetch.mockResolvedValueOnce(created);
  await fillAndSubmit();

  expect(await screen.findByText(errorText('offlineForm'))).toBeOnTheScreen();
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
  expect(screen.getByLabelText('Password').props.value).toBe(PASSWORD);

  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
  const [, retry] = mockFetch.mock.calls[1] as [string, RequestInit];
  expect(JSON.parse(retry.body as string).password).toBe(PASSWORD);
});

it('sends one request for a double tap', async () => {
  let finish: (value: unknown) => void = () => undefined;
  mockFetch.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await fireEvent.changeText(screen.getByLabelText('Email'), 'maya@example.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), PASSWORD);

  // Both taps land before the button has re-rendered as disabled.
  const { onClick } = screen.getByRole('button', { name: 'Create account' }).props;
  await act(async () => {
    onClick({ stopPropagation: jest.fn() });
    onClick({ stopPropagation: jest.fn() });
  });
  expect(mockFetch).toHaveBeenCalledTimes(1);

  finish(created);
  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
});

it('locks the fields and keeps the button busy while sending', async () => {
  let finish: (value: unknown) => void = () => undefined;
  mockFetch.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  await fillAndSubmit();

  expect(screen.getByRole('button', { name: 'Create account' })).toBeBusy();
  expect(screen.getByLabelText('Email').props.editable).toBe(false);
  expect(screen.getByLabelText('Password').props.editable).toBe(false);

  finish(created);
  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
});

it('returns to the waiting account when the changed email is the same one', async () => {
  mockFetch.mockResolvedValueOnce(created);
  await fillAndSubmit();
  await fireEvent.press(await screen.findByRole('button', { name: 'Change email' }));
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');

  mockFetch.mockResolvedValueOnce(refuse(409, 'EMAIL_ALREADY_EXISTS'));
  await fillAndSubmit();

  expect(await screen.findByText('Check your email')).toBeOnTheScreen();
});

it('shows a very long email in full', async () => {
  const email = `${'maya.krishnamurthy-venkataraghavan.'.repeat(5)}coach@a-very-long-company-name.com`;
  mockFetch.mockResolvedValue(
    reply(201, {
      success: true,
      message: 'ok',
      data: { userId: '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f', email, emailVerified: false },
    }),
  );
  await fillAndSubmit(email);
  expect((await screen.findByText(email)).props.numberOfLines).toBeUndefined();
});

it('shows and hides the password', async () => {
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
});
