import { type ReactElement, useState } from 'react';
import { TextInput } from 'react-native';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';
import { secureStorage } from '@/core/storage/secure';
import { MembershipCardProvider } from '@/features/gym';

import { ProfileAnswersProvider } from '../components/ProfileAnswersProvider';
import { useCardHolder } from '../hooks/useCardHolder';
import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { ProfileSetupScreen } from '../screens/ProfileSetupScreen';
import type { ProfileStep } from '../steps';

// Jest's stand-in for the text field doesn't have it.
export const mockSetSelection = jest.fn();
Object.assign(TextInput.prototype, { setSelection: mockSetSelection });

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
export const USER_ID = 'user-1';

const stored = new Map<string, string>();
/** What is on the phone right now. */
export const readStored = (): { userId: string; answers: ProfileAnswers } =>
  JSON.parse(stored.get('profile_answers') ?? 'null');

type SetupProps = { firstStep: ProfileStep; gymRecordName: string | null };

function Setup({ firstStep, gymRecordName }: SetupProps): ReactElement {
  const [step, setStep] = useState(firstStep);
  jest.mocked(router.setParams).mockImplementation((params) => {
    setStep((params as { step: ProfileStep }).step);
  });

  return (
    <MembershipCardProvider holder={useCardHolder()}>
      <ProfileSetupScreen step={step} gymRecordName={gymRecordName} />
    </MembershipCardProvider>
  );
}

type Options = {
  answers?: ProfileAnswers;
  gymRecordName?: string | null;
  /** Whose answers are on the phone. */
  storedFor?: string;
};

/**
 * Opens profile setup on one question. The test file has to mock `expo-router` with
 * `router.navigate`, `router.setParams` and `useIsFocused`.
 */
export async function renderQuestion(
  firstStep: ProfileStep,
  { answers = {}, gymRecordName = null, storedFor = USER_ID }: Options = {},
): Promise<void> {
  jest.mocked(router.navigate).mockClear();
  jest.mocked(router.setParams).mockClear();
  stored.clear();
  stored.set('profile_answers', JSON.stringify({ userId: storedFor, answers }));
  jest.spyOn(secureStorage, 'get').mockImplementation(async (key) => stored.get(key) ?? null);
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
        <ProfileAnswersProvider>
          <GestureHandlerRootView>
            <Setup firstStep={firstStep} gymRecordName={gymRecordName} />
          </GestureHandlerRootView>
        </ProfileAnswersProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await screen.findAllByRole('header');
}
