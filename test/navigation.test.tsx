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
  const { GestureHandlerRootView } = jest.requireActual('react-native-gesture-handler');
  const query = jest.requireActual('@/core/query');
  return {
    AppProviders: ({ children }: { children: unknown }) => (
      <GestureHandlerRootView>
        <QueryClientProvider client={query.queryClient}>{children}</QueryClientProvider>
      </GestureHandlerRootView>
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
const NEW_PROFILE = {
  email: 'maya@example.com',
  name: null,
  goal: null,
  birthDate: null,
  sex: null,
  heightCm: null,
  weightKg: null,
  targetWeightKg: null,
  weeklyPaceKg: null,
  experience: null,
  trainingDays: null,
  workoutMinutes: null,
  activity: null,
  interests: null,
  health: null,
  isComplete: false,
  updatedAt: null,
};
const REPLIES: Record<string, unknown> = {
  refresh: {
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
  },
  session: { user: { id: ID, email: 'maya@example.com' } },
};
const realFetch = globalThis.fetch;
/** The profile that the backend has. A save adds to it. */
let savedProfile: object = NEW_PROFILE;
/** Replaces the reply of one address, such as `profile`. */
let failing: Record<string, () => Promise<{ status: number }>> = {};
const answerRequest = async (url: string, options: RequestInit) => {
  const name = url.split('/').pop() ?? '';
  const { status } = (await failing[name]?.()) ?? { status: 200 };
  if (name === 'profile' && options.method === 'PATCH' && status === 200) {
    savedProfile = { ...savedProfile, ...JSON.parse(String(options.body)) };
  }
  const data = name === 'profile' ? savedProfile : (REPLIES[name] ?? null);
  return {
    status,
    ok: status === 200,
    headers: { get: () => null },
    text: async () =>
      JSON.stringify(
        status === 200
          ? { success: true, data }
          : { success: false, error: { code: 'X', message: 'x' } },
      ),
  };
};
const mockFetch = jest.fn(answerRequest);

beforeEach(() => {
  useSessionStore.setState({ status: 'starting' }, true);
  mockStoreIsReady.current = Promise.resolve();
  mockSecureStore.clear();
  savedProfile = NEW_PROFILE;
  failing = {};
  mockFetch.mockClear();
  mockFetch.mockImplementation(answerRequest);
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
    await waitFor(() => expect(screen.queryByLabelText(/^Your membership card/)).toBeNull());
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

describe('where the app starts', () => {
  const COMPLETE = {
    ...NEW_PROFILE,
    name: 'Maya Rao',
    goal: 'stay_fit',
    birthDate: '1998-03-14',
    sex: 'female',
    heightCm: 172,
    weightKg: 72.5,
    experience: 'beginner',
    trainingDays: 4,
    workoutMinutes: 60,
    activity: 'sitting',
    interests: [],
    health: [],
    isComplete: true,
  };
  const loader = () => screen.queryByRole('progressbar', { name: 'Opening FitMyFeat' });
  const offline = async () => {
    throw new TypeError('Network request failed');
  };
  /** Every page that was open, in order. */
  const openAndWatch = async (initialUrl = '/') => {
    const visited: string[] = [];
    const watch = (path: string, Route: () => unknown) => () => {
      if (visited.at(-1) !== path) visited.push(path);
      return Route() as never;
    };
    await renderRouter(
      {
        ...ROUTES,
        '(app)/join-gym': watch('gym', JoinGymRoute),
        '(app)/profile-setup/[step]': watch('setup', ProfileSetupRoute),
        '(app)/(tabs)/home': watch('home', HomeRoute),
        '(auth)/login': watch('login', LoginRoute),
      },
      { initialUrl },
    );
    return visited;
  };

  beforeEach(() => mockSecureStore.set('refresh_token', 'refresh-0'));

  it.each([
    ['Home, when setup is complete', COMPLETE, '/home', 'home'],
    [
      'the first open question',
      { ...COMPLETE, isComplete: false, sex: null },
      '/profile-setup/sex',
      'setup',
    ],
    ['the gym page, before the first answer', NEW_PROFILE, '/join-gym', 'gym'],
    [
      'the target, when the backend has cleared it',
      { ...COMPLETE, isComplete: false, goal: 'lose_fat' },
      '/profile-setup/target',
      'setup',
    ],
  ])('opens %s, and no other page before it', async (_name, profile, path, page) => {
    savedProfile = profile;
    const visited = await openAndWatch();
    await waitFor(() => expect(screen).toHavePathname(path));
    expect(visited).toEqual([page]);
    expect(router.canGoBack()).toBe(false);
  });

  it('does the same after signing in, without the opening screen', async () => {
    mockSecureStore.clear();
    savedProfile = COMPLETE;
    const visited = await openAndWatch();
    await waitFor(() => expect(screen).toHavePathname('/login'));
    let finishLoading = () => {};
    failing.profile = () =>
      new Promise((resolve) => (finishLoading = () => resolve({ status: 200 })));

    await act(async () => signIn(REPLIES.refresh as Parameters<typeof signIn>[0]));
    // The sign-in page waits with a busy button.
    expect(screen).toHavePathname('/login');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeBusy();
    expect(loader()).toBeNull();

    await act(async () => finishLoading());
    await waitFor(() => expect(screen).toHavePathname('/home'));
    expect(visited).toEqual(['login', 'home']);
    await waitFor(() => expect(router.canGoBack()).toBe(false));
  });

  it('shows the logo until the profile is there', async () => {
    let finishLoading = () => {};
    failing.profile = () =>
      new Promise((resolve) => (finishLoading = () => resolve({ status: 200 })));
    savedProfile = COMPLETE;
    const visited = await openAndWatch();
    await waitFor(() =>
      expect(mockFetch.mock.calls.some(([url]) => url.endsWith('/me/profile'))).toBe(true),
    );
    expect(loader()).toBeOnTheScreen();
    expect(visited).toEqual([]);
    await act(async () => finishLoading());
    await waitFor(() => expect(screen).toHavePathname('/home'));
  });

  it.each([
    ['offline', offline, 'You’re offline', 'Retry'],
    ['a broken server', async () => ({ status: 500 }), 'We couldn’t open the app', 'Try again'],
    ['no such endpoint', async () => ({ status: 404 }), 'We couldn’t open the app', 'Try again'],
  ])('never opens setup because of %s, and can try again', async (_name, fail, title, button) => {
    savedProfile = COMPLETE;
    failing.profile = fail;
    const visited = await openAndWatch();
    expect(await screen.findByText(title, undefined, { timeout: 4_000 })).toBeOnTheScreen();
    expect(visited).toEqual([]);

    failing = {};
    await fireEvent.press(screen.getByRole('button', { name: button }));
    await waitFor(() => expect(screen).toHavePathname('/home'));
    expect(visited).toEqual(['home']);
    expect(screen.queryByText(title)).toBeNull();
  });

  it('shows the same problem when loading fails right after signing in', async () => {
    mockSecureStore.clear();
    savedProfile = COMPLETE;
    await openAndWatch();
    await waitFor(() => expect(screen).toHavePathname('/login'));
    failing.profile = async () => ({ status: 404 });
    await act(async () => signIn(REPLIES.refresh as Parameters<typeof signIn>[0]));
    expect(await screen.findByText('We couldn’t open the app')).toBeOnTheScreen();

    failing = {};
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen).toHavePathname('/home'));
  });

  it('lets someone sign out whose profile never loads', async () => {
    failing.profile = async () => ({ status: 404 });
    await openAndWatch();
    await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen).toHavePathname('/login'));
    expect(mockSecureStore.has('refresh_token')).toBe(false);
  });

  it.each([
    ['Home, when setup is complete', COMPLETE, '/home'],
    [
      'the first open question',
      { ...COMPLETE, isComplete: false, sex: null },
      '/profile-setup/sex',
    ],
  ])('goes on from the gym page to %s', async (_name, profile, path) => {
    savedProfile = profile;
    await openAndWatch('/join-gym');
    await fireEvent.press(await screen.findByRole('button', { name: 'Skip for now' }));
    await waitFor(() => expect(screen).toHavePathname(path));
  });

  it('goes on where another phone has stopped, with the answers on this phone on top', async () => {
    savedProfile = { ...NEW_PROFILE, name: 'Maya Rao' };
    mockSecureStore.set(
      'profile_answers',
      JSON.stringify({ userId: ID, answers: { goal: 'stayFit', birthDate: '1998-03-14' } }),
    );
    await openAndWatch();
    await waitFor(() => expect(screen).toHavePathname('/profile-setup/sex'));
    await waitFor(() => expect(mockSecureStore.has('profile_answers')).toBe(false));
    expect(savedProfile).toMatchObject({ name: 'Maya Rao', goal: 'stay_fit' });
  });

  it('opens a link to a page of the app as before', async () => {
    savedProfile = COMPLETE;
    await openAndWatch('/workouts');
    await waitFor(() => expect(screen).toHavePathname('/workouts'));
  });

  it('asks for a refused answer again from Home', async () => {
    savedProfile = COMPLETE;
    mockSecureStore.set(
      'profile_answers',
      JSON.stringify({ userId: ID, answers: { birthDate: '2020-01-01' } }),
    );
    mockFetch.mockImplementation(async (url, options) => {
      if (options.method !== 'PATCH' || !String(options.body).includes('2020')) {
        return answerRequest(url, options);
      }
      const error = { code: 'VALIDATION_ERROR', message: 'x', fields: { birthDate: 'x' } };
      return {
        status: 422,
        ok: false,
        headers: { get: () => null },
        text: async () => JSON.stringify({ success: false, error }),
      };
    });
    await openAndWatch();
    await waitFor(() => expect(screen).toHavePathname('/profile-setup/birth-date'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 18 years old/);
  });
});
