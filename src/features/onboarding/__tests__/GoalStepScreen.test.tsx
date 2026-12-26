import { ScrollView } from 'react-native';

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GoalStepScreen } from '../screens/GoalStepScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), dismissTo: jest.fn() } }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const ERROR = 'Pick a goal to continue.';

const option = (name: string) => screen.getByRole('radio', { name });
const pressContinue = () => fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

beforeEach(async () => {
  jest.mocked(router.navigate).mockClear();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalStepScreen />
    </SafeAreaProvider>,
  );
});

it('offers five goals and picks none by itself', () => {
  const options = screen.getAllByRole('radio');

  expect(options).toHaveLength(5);
  options.forEach((each) => expect(each).not.toBeChecked());
});

it('keeps only the last goal that was tapped', async () => {
  await fireEvent.press(option('Lose fat'));
  await fireEvent.press(option('Stay fit'));

  expect(option('Lose fat')).not.toBeChecked();
  expect(option('Stay fit')).toBeChecked();
});

it('asks for a goal first, and drops the message once one is picked', async () => {
  await pressContinue();
  expect(await screen.findByText(ERROR)).toBeOnTheScreen();
  expect(router.navigate).not.toHaveBeenCalled();

  await fireEvent.press(option('Build muscle'));
  expect(screen.queryByText(ERROR)).toBeNull();
  await pressContinue();
  expect(router.navigate).toHaveBeenCalledTimes(1);
});

it('scrolls to the message after every failed try', async () => {
  const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
  await pressContinue();
  await waitFor(() => expect(scrollToEnd).toHaveBeenCalledTimes(1));
  await pressContinue();
  await waitFor(() => expect(scrollToEnd).toHaveBeenCalledTimes(2));
});

it('goes back to the name', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));

  expect(router.dismissTo).toHaveBeenCalledWith('/profile-setup/name');
});
