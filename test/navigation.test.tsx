import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import * as SplashScreen from 'expo-splash-screen';

import AppLayout from '@/app/(app)/_layout';
import HomeRoute from '@/app/(app)/(tabs)/home';
import ProgressRoute from '@/app/(app)/(tabs)/progress';
import ShopRoute from '@/app/(app)/(tabs)/shop';
import WorkoutsRoute from '@/app/(app)/(tabs)/workouts';
import TabsLayout from '@/app/(app)/(tabs)/_layout';
import AccountRoute from '@/app/(app)/account';
import JoinGymRoute from '@/app/(app)/join-gym';
import ProfileSetupRoute from '@/app/(app)/profile-setup/[step]';
import AuthLayout from '@/app/(auth)/_layout';
import ForgotPasswordRoute from '@/app/(auth)/forgot-password';
import LoginRoute from '@/app/(auth)/login';
import RegisterRoute from '@/app/(auth)/register';
import ResetPasswordRoute from '@/app/(links)/reset-password';
import VerifyEmailRoute from '@/app/(links)/verify-email';
import LinksLayout from '@/app/(links)/_layout';
import RootLayout from '@/app/_layout';
import IndexRoute from '@/app/index';
import { signIn, startSession, useSessionStore } from '@/core/auth';
import { queryClient } from '@/core/query';

const mockSecureStore = new Map<string, string>();
const mockStoreIsReady = { current: Promise.resolve() };
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    await mockStoreIsReady.current;
    return mockSecureStore.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => void mockSecureStore.set(key, value),
  deleteItemAsync: async (key: string) => void mockSecureStore.delete(key),
}));
jest.mock('expo-sqlite/kv-store', () => ({
  getItem: () => 'true',
  setItem: jest.fn(),
}));
jest.mock('../global.css', () => ({}));
// Tests don't need to wait for the loader. The one about the loader holds the app open itself.
jest.mock('@/features/auth/constants', () => ({
  ...jest.requireActual('@/features/auth/constants'),
  MIN_OPENING_MS: 0,
}));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  setOptions: jest.fn(),
  hide: jest.fn(),
}));
jest.mock('@/providers', () => {
  const { QueryClientProvider } = jest.requireActual('@tanstack/react-query');
  const query = jest.requireActual('@/core/query');
  return {
    AppProviders: ({ children }: { children: unknown }) => (
      <QueryClientProvider client={query.queryClient}>{children}</QueryClientProvider>
    ),
  };
});

const ROUTES = {
  _layout: RootLayout,
  index: IndexRoute,
  '(app)/_layout': AppLayout,
  '(app)/account': AccountRoute,
  '(app)/(tabs)/_layout': TabsLayout,
  '(app)/(tabs)/home': HomeRoute,
  '(app)/(tabs)/workouts': WorkoutsRoute,
  '(app)/(tabs)/progress': ProgressRoute,
  '(app)/(tabs)/shop': ShopRoute,
  '(app)/join-gym': JoinGymRoute,
  '(app)/profile-setup/[step]': ProfileSetupRoute,
  '(auth)/_layout': AuthLayout,
  '(auth)/login': LoginRoute,
  '(auth)/forgot-password': ForgotPasswordRoute,
  '(auth)/register': RegisterRoute,
  '(links)/_layout': LinksLayout,
  '(links)/reset-password': ResetPasswordRoute,
  '(links)/verify-email': VerifyEmailRoute,
};
const ID = '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f';
const REPLIES: Record<string, unknown> = {
  refresh: {
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
  },
  session: { user: { id: ID, email: 'maya@example.com' } },
};
const realFetch = globalThis.fetch;
const mockFetch = jest.fn(async (url: string, _options: RequestInit) => ({
  status: 200,
  ok: true,
  headers: { get: () => null },
  text: async () =>
    JSON.stringify({ success: true, data: REPLIES[url.split('/').pop() ?? ''] ?? null }),
}));

beforeEach(() => {
  useSessionStore.setState({ status: 'starting' }, true);
  mockStoreIsReady.current = Promise.resolve();
  mockSecureStore.clear();
  mockFetch.mockClear();
  jest.mocked(SplashScreen.hide).mockClear();
  globalThis.fetch = mockFetch as unknown as typeof fetch;
});
afterEach(() => {
  queryClient.clear();
  globalThis.fetch = realFetch;
});

it('opens sign in when nobody is signed in', async () => {
  await renderRouter(ROUTES, { initialUrl: '/' });
  await waitFor(() => expect(screen).toHavePathname('/login'));
});

it.each(['/home', '/account', '/profile-setup/goal'])(
  'asks to sign in when a link opens %s',
  async (initialUrl) => {
    await renderRouter(ROUTES, { initialUrl });
    expect(await screen.findByRole('link', { name: 'Forgot password?' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/login');
  },
);

it.each(['/login', '/register'])(
  'opens the gym page when a link opens %s for someone who is signed in',
  async (initialUrl) => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl });
    await waitFor(() => expect(screen).toHavePathname('/join-gym'));
  },
);

it('shows the logo with a loader until the first real screen, and never again', async () => {
  const loader = () => screen.queryByRole('progressbar', { name: 'Opening FitMyFeat' });
  let finishReading = () => {};
  mockStoreIsReady.current = new Promise((resolve) => (finishReading = resolve));
  await renderRouter(ROUTES, { initialUrl: '/' });
  expect(loader()).toBeOnTheScreen();

  finishReading();
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeOnTheScreen();
  await waitFor(() => expect(loader()).toBeNull());
  // Jest never loads the logo, so this also proves that the app doesn't wait for it.
  expect(SplashScreen.hide).toHaveBeenCalled();

  // Passes through the start route again.
  await act(async () => router.replace('/'));
  expect(loader()).toBeNull();
  expect(screen).toHavePathname('/login');
});

it('verifies the email when the link starts the app', async () => {
  await renderRouter(ROUTES, { initialUrl: '/verify-email?token=cold' });

  expect(await screen.findByText('Email verified')).toBeOnTheScreen();
  expect(mockFetch.mock.calls[0]?.[1].body).toBe('{"token":"cold"}');
});

it('opens the gym screen when the stored login works, and sign in after signing out', async () => {
  mockSecureStore.set('refresh_token', 'refresh-0');
  await renderRouter(ROUTES, { initialUrl: '/' });
  await waitFor(() => expect(screen).toHavePathname('/join-gym'));

  await act(async () => {
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
  });

  await waitFor(() => expect(screen).toHavePathname('/login'));
  expect(mockSecureStore.size).toBe(0);
});

it('carries the email through the whole password reset, and back to sign in', async () => {
  const press = (name: string, role: 'button' | 'link' = 'button') =>
    fireEvent.press(screen.getByRole(role, { name }));
  await renderRouter(ROUTES, { initialUrl: '/' });
  await fireEvent.changeText(await screen.findByLabelText('Email'), 'maya@example.com');

  await press('Forgot password?', 'link');
  expect(screen).toHavePathname('/forgot-password');
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
  await press('Send reset link');
  expect(await screen.findByText('Check your email')).toBeOnTheScreen();

  await act(async () => router.push('/reset-password?token=t1'));
  await fireEvent.changeText(screen.getByLabelText('New password'), 'deadlift-by-dawn');
  await press('Save new password');
  expect(await screen.findByText('Password updated')).toBeOnTheScreen();

  await press('Sign in');
  expect(screen).toHavePathname('/login');
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
  expect(screen.getByLabelText('Password').props.autoFocus).toBe(true);
  await waitFor(() => expect(router.canGoBack()).toBe(false));
});

it('leaves a used link for a fresh sign in, also when it opened over another page', async () => {
  await renderRouter(ROUTES, { initialUrl: '/' });
  await fireEvent.changeText(await screen.findByLabelText('Password'), 'typed before');
  await fireEvent.press(screen.getByRole('link', { name: 'Forgot password?' }));
  await act(async () => router.push('/verify-email?token=t1'));
  expect(await screen.findByText('Email verified')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen).toHavePathname('/login');
  expect(screen.getByLabelText('Password').props.value).toBe('');
  await waitFor(() => expect(router.canGoBack()).toBe(false));
});

it('returns to what was typed with the back arrow', async () => {
  await renderRouter(ROUTES, { initialUrl: '/' });
  await fireEvent.changeText(await screen.findByLabelText('Email'), 'maya@example.com');
  await fireEvent.press(screen.getByRole('link', { name: 'Forgot password?' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));

  expect(screen).toHavePathname('/login');
  expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
});

it('opens the app after a retry when the connection dropped right after signing in', async () => {
  await renderRouter(ROUTES, { initialUrl: '/' });
  await waitFor(() => expect(screen).toHavePathname('/login'));

  mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
  await act(async () => signIn(REPLIES.refresh as Parameters<typeof signIn>[0]));
  expect(screen.getByText('You’re offline')).toBeOnTheScreen();
  await act(async () => startSession());
  // The loader covers the empty start route, and goes once the first real page is there.
  await waitFor(() =>
    expect(screen.queryByRole('progressbar', { name: 'Opening FitMyFeat' })).toBeNull(),
  );

  await waitFor(() => expect(screen).toHavePathname('/join-gym'));
  expect(await screen.findByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
});

it('never shows the empty start route while signing in or out', async () => {
  const visited: string[] = [];
  const CountedIndex = () => {
    visited.push('/');
    return IndexRoute();
  };
  await renderRouter({ ...ROUTES, index: CountedIndex }, { initialUrl: '/' });
  await waitFor(() => expect(screen).toHavePathname('/login'));
  visited.length = 0;

  await act(async () => signIn(REPLIES.refresh as Parameters<typeof signIn>[0]));
  await waitFor(() => expect(screen).toHavePathname('/join-gym'));
  // The old page goes once the new one covers it.
  await waitFor(() => expect(router.canGoBack()).toBe(false));
  await act(async () => {
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
  });
  await waitFor(() => expect(screen).toHavePathname('/login'));

  expect(visited).toEqual([]);
  await waitFor(() => expect(router.canGoBack()).toBe(false));
});

describe('joining a gym', () => {
  it('asks to sign in first', async () => {
    await renderRouter(ROUTES, { initialUrl: '/join-gym' });
    await waitFor(() => expect(screen).toHavePathname('/login'));
  });

  it('can be skipped, and Back returns to it', async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/join-gym'));

    await fireEvent.press(await screen.findByRole('button', { name: 'Skip for now' }));
    expect(screen).toHavePathname('/profile-setup/name');
    await act(async () => router.back());
    expect(screen).toHavePathname('/join-gym');
  });

  it('opens the next page once after a double tap', async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/' });
    const skip = await screen.findByRole('button', { name: 'Skip for now' });

    await act(async () => {
      void fireEvent.press(skip);
      void fireEvent.press(skip);
    });
    expect(screen).toHavePathname('/profile-setup/name');
    await act(async () => router.back());
    expect(screen).toHavePathname('/join-gym');
  });

  it('leads into the questions, where Back keeps what was typed', async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Skip for now' }));
    await fireEvent.changeText(await screen.findByLabelText('Name'), 'Maya Rao');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen).toHavePathname('/profile-setup/goal'));

    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    await waitFor(() => expect(screen).toHavePathname('/profile-setup/name'));
    expect((await screen.findByLabelText('Name')).props.value).toBe('Maya Rao');
    // All questions are one page, so this leaves them.
    await act(async () => router.back());
    expect(screen).toHavePathname('/join-gym');
  });

  it('greets by name on Home, whose account page can sign out and forgets every answer', async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    mockSecureStore.set(
      'profile_answers',
      JSON.stringify({ userId: ID, answers: { name: 'Maya Rao', goal: 'stayFit' } }),
    );
    await renderRouter(ROUTES, { initialUrl: '/profile-setup/plan' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Go to Home' }));
    await waitFor(() => expect(screen).toHavePathname('/home'));
    expect(screen.getByRole('header', { name: 'Hi, Maya' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Your membership card/)).toBeOnTheScreen();
    // Back can't return into the finished setup.
    await waitFor(() => expect(router.canGoBack()).toBe(false));

    await fireEvent.press(screen.getByRole('button', { name: 'Account' }));
    await waitFor(() => expect(screen).toHavePathname('/account'));
    await act(async () => {
      await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
    });
    await waitFor(() => expect(screen).toHavePathname('/login'));
    expect(mockSecureStore.size).toBe(0);
  });

  it('does not open a question that does not exist', async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/profile-setup/shoe-size' });
    expect(await screen.findByText(/Unmatched Route/)).toBeOnTheScreen();
  });
});

describe('the tabs', () => {
  beforeEach(async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/home' });
    await screen.findByRole('tab', { name: 'Home' });
  });

  it.each([
    ['Workouts', '/workouts'],
    ['Progress', '/progress'],
    ['Shop', '/shop'],
  ])('opens %s and shows that it is open', async (name, path) => {
    expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name }));

    expect(screen).toHavePathname(path);
    expect(screen.getByRole('tab', { name })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Home' })).not.toBeSelected();
    expect(screen.getByRole('header', { name })).toBeOnTheScreen();
  });

  it('opens the gym page from Check-in, and Back returns', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Check-in' }));
    expect(screen).toHavePathname('/join-gym');
    await act(async () => router.back());
    expect(screen).toHavePathname('/home');
  });
});

describe('an email link while someone is signed in', () => {
  beforeEach(async () => {
    mockSecureStore.set('refresh_token', 'refresh-0');
    await renderRouter(ROUTES, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/join-gym'));
  });

  it('verifies the email and returns to the app', async () => {
    await act(async () => router.push('/verify-email?token=t1'));
    expect(await screen.findByText('Email verified')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(screen).toHavePathname('/join-gym');
    await waitFor(() => expect(router.canGoBack()).toBe(false));
  });

  it('signs this device out after resetting the password of the same account', async () => {
    await act(async () => router.push('/reset-password?token=t1'));
    await fireEvent.changeText(screen.getByLabelText('New password'), 'deadlift-by-dawn');
    mockFetch.mockImplementation(async (url: string) => {
      const isRevoked = url.endsWith('/auth/session');
      return {
        status: isRevoked ? 401 : 200,
        ok: !isRevoked,
        headers: { get: () => null },
        text: async () =>
          JSON.stringify(
            isRevoked
              ? { success: false, error: { code: 'SESSION_REVOKED', message: 'x' } }
              : { success: true, data: null },
          ),
      };
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Save new password' }));

    expect(await screen.findByText('Password updated')).toBeOnTheScreen();
    await waitFor(() => expect(mockSecureStore.has('refresh_token')).toBe(false));
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen).toHavePathname('/login');
    expect(screen.getByLabelText('Email').props.value).toBe('maya@example.com');
  });
});
