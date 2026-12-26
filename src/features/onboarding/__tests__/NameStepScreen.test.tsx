import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NameStepScreen } from '../screens/NameStepScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const open = (gymRecordName?: string) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NameStepScreen gymRecordName={gymRecordName} />
    </SafeAreaProvider>,
  );
const pressContinue = () => fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

beforeEach(() => jest.mocked(router.navigate).mockClear());

it('fills in the name from the gym record and says so', async () => {
  await open('Maya Rao');

  expect(screen.getByLabelText('Name').props.value).toBe('Maya Rao');
  expect(screen.getByText(/^Filled in from your gym’s record/)).toBeOnTheScreen();
  expect(screen.getByRole('progressbar', { name: 'Profile setup' })).toBeOnTheScreen();
});

it('starts empty without a gym record, and does not mention one', async () => {
  await open();

  expect(screen.getByLabelText('Name').props.value).toBe('');
  expect(screen.queryByText(/gym’s record/)).toBeNull();
});

it.each([
  ['', 'Enter your name.'],
  ['   ', 'Enter your name.'],
  ['a'.repeat(101), 'Use at most 100 characters.'],
])('refuses the name "%s"', async (name, message) => {
  await open();
  await fireEvent.changeText(screen.getByLabelText('Name'), name);
  await pressContinue();

  expect(await screen.findByText(message)).toBeOnTheScreen();
  expect(router.navigate).not.toHaveBeenCalled();
});

it('continues with a name', async () => {
  await open();
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Maya Rao');
  await pressContinue();

  expect(router.navigate).toHaveBeenCalledWith('/profile-setup/goal');
});
