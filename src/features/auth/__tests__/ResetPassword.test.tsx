import type { ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';

import { AUTH_ERRORS } from '../constants';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';

jest.mock('expo-router', () => ({
  router: {},
  useFocusEffect: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const PASSWORD = ' deadlift-by-dawn ';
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
const refuse = (status: number, code: string, fields?: Record<string, string>) =>
  reply(status, { success: false, error: { code, message: 'raw server text', fields } });
const offline = new TypeError('Network request failed');

const open = (subject: ReactElement) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>{subject}</QueryClientProvider>
    </SafeAreaProvider>,
  );
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
async function save(password = PASSWORD): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText('New password'), password);
  await press('Save new password');
}

beforeEach(() => {
  useSessionStore.setState({ status: 'signedOut', reason: null, email: 'maya@example.com' }, true);
  mockFetch.mockReset();
  globalThis.fetch = mockFetch as typeof fetch;
  queryClient = new QueryClient();
});
afterEach(() => {
  queryClient.clear();
  globalThis.fetch = realFetch;
});

describe('asking for a link', () => {
  it('says the same whether or not the account exists, also for a second link', async () => {
    mockFetch.mockResolvedValue(done);
    await open(<ForgotPasswordScreen />);
    await press('Send reset link');
    expect(await screen.findByText(/^If this email has an account, we sent a reset/)).toBeVisible();

    await press('Send a new link');
    expect(
      await screen.findByText(/^If this email has an account, we sent a new link/),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Send again in 0:30' })).toBeDisabled();
  });

  it('asks for a full email without a request', async () => {
    await open(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'maya@example');
    await press('Send reset link');
    expect(await screen.findByText(AUTH_ERRORS.emailInvalid)).toBeOnTheScreen();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each([
    ['an email only the backend refuses', refuse(422, 'VALIDATION_ERROR', { email: 'raw' })],
    ['too many attempts', refuse(429, 'RATE_LIMIT_EXCEEDED')],
  ])('explains %s and keeps the email', async (name, response) => {
    mockFetch.mockResolvedValue(response);
    await open(<ForgotPasswordScreen />);
    await press('Send reset link');
    const message = name === 'too many attempts' ? 'rateLimited' : 'emailInvalid';
    expect(await screen.findByText(AUTH_ERRORS[message])).toBeOnTheScreen();
    expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeEnabled();
  });
});

describe('choosing a new password', () => {
  it('saves exactly what was typed', async () => {
    mockFetch.mockResolvedValue(done);
    await open(<ResetPasswordScreen token="t1" />);
    expect(screen.getByLabelText('New password').props.secureTextEntry).toBe(false);
    await save();

    expect(await screen.findByText('Password updated')).toBeOnTheScreen();
    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(options.body as string)).toEqual({ token: 't1', newPassword: PASSWORD });
  });

  it('mentions the length only after Save is tapped', async () => {
    await open(<ResetPasswordScreen token="t1" />);
    await fireEvent.changeText(screen.getByLabelText('New password'), 'deadlift');
    await fireEvent(screen.getByLabelText('New password'), 'blur');
    expect(screen.queryByText(AUTH_ERRORS.passwordTooShort)).toBeNull();

    await press('Save new password');
    expect(await screen.findByText(AUTH_ERRORS.passwordTooShort)).toBeOnTheScreen();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it.each(['INVALID_TOKEN', 'TOKEN_EXPIRED', 'TOKEN_ALREADY_USED'])(
    'offers a new link for the known email after %s',
    async (code) => {
      mockFetch.mockResolvedValueOnce(refuse(400, code)).mockResolvedValueOnce(done);
      await open(<ResetPasswordScreen token="t1" />);
      await save();
      expect(await screen.findByText('This link no longer works')).toBeOnTheScreen();
      expect(screen.queryByText(/may already be saved/)).toBeNull();

      await press('Send reset link');
      expect(await screen.findByText('Check your email')).toBeOnTheScreen();
      const [url, options] = mockFetch.mock.calls[1] as [string, RequestInit];
      expect(url).toMatch(/forgot-password$/);
      expect(JSON.parse(options.body as string)).toEqual({ email: 'maya@example.com' });
    },
  );

  it('says the password may be saved when the first reply got lost', async () => {
    mockFetch.mockRejectedValueOnce(offline);
    mockFetch.mockResolvedValueOnce(refuse(400, 'TOKEN_ALREADY_USED'));
    await open(<ResetPasswordScreen token="t1" />);
    await save();
    expect(await screen.findByText(AUTH_ERRORS.offlineForm)).toBeOnTheScreen();
    expect(screen.getByLabelText('New password').props.value).toBe(PASSWORD);

    await press('Try again');
    expect(await screen.findByText(/may already be saved/)).toBeOnTheScreen();
  });

  it('keeps the password after too many attempts', async () => {
    mockFetch.mockResolvedValue(refuse(429, 'RATE_LIMIT_EXCEEDED'));
    await open(<ResetPasswordScreen token="t1" />);
    await save();
    expect(await screen.findByText(AUTH_ERRORS.rateLimited)).toBeOnTheScreen();
    expect(screen.getByLabelText('New password').props.value).toBe(PASSWORD);
  });

  it('stops at a deleted account', async () => {
    mockFetch.mockResolvedValue(refuse(403, 'ACCOUNT_DELETED'));
    await open(<ResetPasswordScreen token="t1" />);
    await save();
    expect(await screen.findByText('This account was deleted')).toBeOnTheScreen();
  });

  it('treats a link without a token as dead', async () => {
    await open(<ResetPasswordScreen token={null} />);
    expect(screen.getByText('This link no longer works')).toBeOnTheScreen();
  });
});
