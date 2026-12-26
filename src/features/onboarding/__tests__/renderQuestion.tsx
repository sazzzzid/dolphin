import { type ReactElement, useState } from 'react';
import { TextInput } from 'react-native';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';
import { secureStorage } from '@/core/storage/secure';
import { apiClient } from '@/core/api';
import { AppError } from '@/core/errors';
import { MembershipCardProvider } from '@/features/gym';
import { type ProfileAnswers, ProfileProvider, useProfileLoading } from '@/features/profile';

import { useCardHolder } from '../hooks/useCardHolder';
import { ProfileSetupScreen } from '../screens/ProfileSetupScreen';

import type { z } from 'zod';
import type { ProfilePage } from '../steps';

// Jest's stand-in for the text field doesn't have it.
export const mockSetSelection = jest.fn();
Object.assign(TextInput.prototype, { setSelection: mockSetSelection });

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
export const USER_ID = 'user-1';

const stored = new Map<string, string>();
/** The profile as the backend sends it, before the first answer. */
const EMPTY_REPLY = {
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
type Body = Record<string, unknown>;

const checkReply = (options: unknown, reply: unknown) =>
  (options as { schema: z.ZodType }).schema.parse(reply) as never;

/** What the backend does with a save. Without a connection, unless a test says otherwise. */
export const mockSave = jest.fn<Promise<Body | void>, [Body]>();
const rejectOffline = async () => {
  throw new AppError('NETWORK', 'Test');
};
/** Accepts every answer, like the backend. */
export function acceptSaves(saved: Body = {}): void {
  let profile: Body = { ...EMPTY_REPLY, ...saved };
  mockSave.mockImplementation(async (body) => (profile = { ...profile, ...body }));
}

/** What is on the phone right now. */
export const readStored = (): { userId: string; answers: ProfileAnswers } =>
  JSON.parse(stored.get('profile_answers') ?? 'null');

type SetupProps = { firstPage: ProfilePage; gymRecordName: string | null };

/** The app draws no page before the profile is loaded either. */
function WhenReady({ children }: { children: ReactElement }): ReactElement | null {
  return useProfileLoading().status === 'ready' ? children : null;
}

function Setup({ firstPage, gymRecordName }: SetupProps): ReactElement {
  const [page, setPage] = useState(firstPage);
  jest.mocked(router.setParams).mockImplementation((params) => {
    setPage((params as { step: ProfilePage }).step);
  });

  return (
    <MembershipCardProvider holder={useCardHolder()}>
      <ProfileSetupScreen page={page} gymRecordName={gymRecordName} />
    </MembershipCardProvider>
  );
}

type Options = {
  answers?: ProfileAnswers;
  gymRecordName?: string | null;
  /** What the backend has already, in its own words. */
  saved?: Body;
  /** Whose answers are on the phone. */
  storedFor?: string;
};

/**
 * Opens profile setup on one question. The test file has to mock `expo-router` with
 * `router.navigate`, `router.setParams`, `useIsFocused` and `useNavigationContainerRef`.
 */
export async function renderQuestion(
  firstPage: ProfilePage,
  { answers = {}, gymRecordName = null, saved = {}, storedFor = USER_ID }: Options = {},
): Promise<void> {
  jest.mocked(router.navigate).mockClear();
  jest.mocked(router.setParams).mockClear();
  stored.clear();
  stored.set('profile_answers', JSON.stringify({ userId: storedFor, answers }));
  if (!mockSave.getMockImplementation()) mockSave.mockImplementation(rejectOffline);
  jest
    .spyOn(apiClient, 'get')
    .mockImplementation(async (...args: unknown[]) =>
      checkReply(args[1], { ...EMPTY_REPLY, ...saved }),
    );
  jest.spyOn(apiClient, 'patch').mockImplementation(async (...args: unknown[]) =>
    // As JSON, because that drops what is undefined.
    checkReply(args[2], await mockSave(JSON.parse(JSON.stringify(args[1])))),
  );
  jest.spyOn(secureStorage, 'get').mockImplementation(async (key) => stored.get(key) ?? null);
  jest.spyOn(secureStorage, 'remove').mockImplementation(async (key) => {
    stored.delete(key);
  });
  jest.spyOn(secureStorage, 'set').mockImplementation(async (key, value) => {
    stored.set(key, value);
  });
  useSessionStore.setState(
    { status: 'signedIn', user: { id: USER_ID, email: 'maya@example.com' } },
    true,
  );
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
      >
        <ProfileProvider>
          <GestureHandlerRootView>
            <WhenReady>
              <Setup firstPage={firstPage} gymRecordName={gymRecordName} />
            </WhenReady>
          </GestureHandlerRootView>
        </ProfileProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await screen.findAllByRole('header');
}
