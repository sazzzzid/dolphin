import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { startSession } from '@/core/auth';

import { LaunchProblemScreen } from '../screens/LaunchProblemScreen';
import { OpeningScreen } from '../screens/OpeningScreen';

jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/core/auth', () => ({ startSession: jest.fn() }));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

it.each(['load', 'error'])('shows the logo with a loader, and reports its %s', async (event) => {
  const onLogoReady = jest.fn();
  await render(<OpeningScreen onLogoReady={onLogoReady} />);
  expect(screen.getByRole('progressbar', { name: 'Opening FitMyFeat' })).toBeOnTheScreen();
  expect(onLogoReady).not.toHaveBeenCalled();

  await fireEvent(screen.getByLabelText('FitMyFeat'), event, { nativeEvent: {} });
  expect(onLogoReady).toHaveBeenCalledTimes(1);
});

it.each([
  ['offline', 'You’re offline', 'Retry'],
  ['failed', 'We couldn’t open the app', 'Try again'],
] as const)('%s: explains it and tries again', async (problem, title, button) => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LaunchProblemScreen problem={problem} />
    </SafeAreaProvider>,
  );
  expect(screen.getByText(title)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: button }));
  expect(startSession).toHaveBeenCalledTimes(1);
  jest.mocked(startSession).mockClear();
});
