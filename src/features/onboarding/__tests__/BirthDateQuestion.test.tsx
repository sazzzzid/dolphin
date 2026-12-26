import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { renderQuestion } from './renderQuestion';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), setParams: jest.fn() },
  useIsFocused: () => true,
  useNavigationContainerRef: () => ({ getRootState: () => undefined }),
}));

const ERROR = 'You need to be at least 18 years old.';

const wheel = (name: string) => screen.getByLabelText(name);
const pressContinue = () => fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
/** Turns a wheel the way a screen reader does. */
const turn = async (name: string, actionName: 'increment' | 'decrement', times = 1) => {
  for (let count = 0; count < times; count += 1) {
    await fireEvent(wheel(name), 'accessibilityAction', { nativeEvent: { actionName } });
  }
};
const expectDate = (day: string, month: string, year: string) => {
  expect(wheel('Day')).toHaveAccessibilityValue({ text: day });
  expect(wheel('Month')).toHaveAccessibilityValue({ text: month });
  expect(wheel('Year')).toHaveAccessibilityValue({ text: year });
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 5, 15, 12) });
  await renderQuestion('birth-date');
});
afterEach(() => jest.useRealTimers());

it('starts on the date of the design and continues with it', async () => {
  expectDate('14', 'March', '1998');

  await pressContinue();
  await waitFor(() => expect(router.setParams).toHaveBeenCalledWith({ step: 'sex' }));
});

it('turns each wheel on its own', async () => {
  await turn('Day', 'increment');
  await turn('Month', 'decrement');
  await turn('Year', 'decrement', 2);

  expectDate('15', 'February', '2000');
});

it('moves to the last day when the month gets shorter, and does not go past it', async () => {
  await turn('Day', 'increment', 17);
  expectDate('31', 'March', '1998');

  await turn('Month', 'increment');
  expectDate('30', 'April', '1998');
  await turn('Day', 'increment');
  expectDate('30', 'April', '1998');
});

it('turns back from a day that the month does not have, once the wheel stands still', async () => {
  const ROW_HEIGHT = 56;
  const at = (day: number) => ({
    nativeEvent: { contentOffset: { x: 0, y: (day - 1) * ROW_HEIGHT } },
  });
  // The first copy of a row is in the part that scrolls, the second one in the band.
  const [row] = within(wheel('Day')).getAllByText('1', { includeHiddenElements: true });
  const days = row ?? wheel('Day');
  await turn('Month', 'decrement');

  await fireEvent(days, 'scrollBeginDrag', at(14));
  await fireEvent(days, 'momentumScrollEnd', at(31));
  expectDate('28', 'February', '1998');

  // The wheel now turns back by itself. That is not a new choice.
  await fireEvent(days, 'momentumScrollEnd', at(30));
  expectDate('28', 'February', '1998');
});

it('drops 29 February in a year that has none', async () => {
  await turn('Year', 'decrement', 2);
  await turn('Month', 'decrement');
  await turn('Day', 'increment', 15);
  expectDate('29', 'February', '2000');

  await turn('Year', 'decrement');
  expectDate('28', 'February', '2001');
});

it('stops at both ends', async () => {
  await turn('Month', 'decrement', 5);
  expectDate('14', 'January', '1998');
  await turn('Year', 'decrement', 40);
  expectDate('14', 'January', '2008');
});

it('refuses someone under 18 until the date is changed', async () => {
  await turn('Year', 'decrement', 10);
  await turn('Month', 'increment', 4);
  await pressContinue();
  expect(await screen.findByText(ERROR)).toBeOnTheScreen();
  expect(router.setParams).not.toHaveBeenCalled();

  await turn('Year', 'increment');
  await act(async () => {});
  expect(screen.queryByText(ERROR)).toBeNull();
});
