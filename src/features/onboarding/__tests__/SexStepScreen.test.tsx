import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SexStepScreen } from '../screens/SexStepScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), dismissTo: jest.fn() } }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const ERROR = 'Pick an answer to continue.';

const option = (name: string) => screen.getByRole('radio', { name });
const pressContinue = () => fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

beforeEach(async () => {
  jest.mocked(router.navigate).mockClear();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SexStepScreen />
    </SafeAreaProvider>,
  );
});

it('picks no answer by itself, and asks for one', async () => {
  screen.getAllByRole('radio').forEach((each) => expect(each).not.toBeChecked());

  await pressContinue();
  expect(await screen.findByText(ERROR)).toBeOnTheScreen();
  expect(router.navigate).not.toHaveBeenCalled();
});

it.each(['Female', 'Male', 'Prefer not to say'])('continues with "%s"', async (answer) => {
  await fireEvent.press(option(answer));
  expect(option(answer)).toBeChecked();
  expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);

  await pressContinue();
  expect(router.navigate).toHaveBeenCalledTimes(1);
});

it('goes back to the birth date', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));

  expect(router.dismissTo).toHaveBeenCalledWith('/profile-setup/birth-date');
});
