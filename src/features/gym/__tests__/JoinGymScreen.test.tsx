import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';

import { JoinGymScreen } from '../screens/JoinGymScreen';

jest.mock('expo-router', () => ({ router: {}, useFocusEffect: jest.fn() }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const GYM_CODE_ERROR = 'Enter the 4-digit gym code, like 0427.';
const MEMBER_CODE_ERROR = 'Enter the full MEM code, like MEM-0163.';

const pressSend = () => fireEvent.press(screen.getByRole('button', { name: 'Send request' }));

beforeEach(async () => {
  useSessionStore.setState(
    {
      status: 'signedIn',
      user: { id: '3f2b8c1e-7d4a-4c5b-9e6f-1a2b3c4d5e6f', email: 'maya@example.com' },
    },
    true,
  );
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={new QueryClient()}>
        <JoinGymScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
});

it('shows which account is signed in', () => {
  expect(screen.getByRole('header', { name: 'Join your gym' })).toBeOnTheScreen();
  expect(screen.getByText('Signed in as maya@example.com')).toBeOnTheScreen();
});

it('explains what is missing under each empty field', async () => {
  await pressSend();

  expect(await screen.findByText(GYM_CODE_ERROR)).toBeOnTheScreen();
  expect(screen.getByText(MEMBER_CODE_ERROR)).toBeOnTheScreen();
});

it('shows no error for a field that was only visited', async () => {
  await fireEvent(screen.getByLabelText('Gym code'), 'focus');
  await fireEvent(screen.getByLabelText('Gym code'), 'blur');

  expect(screen.queryByText(GYM_CODE_ERROR)).toBeNull();
});

it('clears the errors once both codes are right, and keeps them in the fields', async () => {
  await pressSend();
  await fireEvent.changeText(screen.getByLabelText('Gym code'), '0427');
  await fireEvent.changeText(screen.getByLabelText('MEM code'), 'MEM-0163');
  await pressSend();

  expect(screen.queryByText(GYM_CODE_ERROR)).toBeNull();
  expect(screen.queryByText(MEMBER_CODE_ERROR)).toBeNull();
  expect(screen.getByLabelText('Gym code').props.value).toBe('0427');
  expect(screen.getByLabelText('MEM code').props.value).toBe('MEM-0163');
});
