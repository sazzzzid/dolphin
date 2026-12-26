import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionStore } from '@/core/auth';
import { AppError } from '@/core/errors';

import { MembershipCardProvider } from '../components/MembershipCardProvider';
import { joinRequestApi } from '../fetchers/joinRequest.fetchers';
import { JoinGymScreen } from '../screens/JoinGymScreen';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useIsFocused: () => true,
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const NO_MATCH = 'These codes don’t match a member. Check both with your gym and try again.';

let queryClient: QueryClient;
let userCount = 0;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const typeCodes = async (digits: string) => {
  for (const digit of digits) await press(digit);
};
const valueOf = (label: string) => screen.getByLabelText(label).props.value;
const send = async (gymCode: string, memberCode: string) => {
  await typeCodes(gymCode + memberCode);
  await press('Send request');
};
const waitForApprovalPage = () =>
  screen.findByRole('header', { name: 'Waiting for approval' }, { timeout: 3000 });

beforeEach(async () => {
  jest.mocked(router.navigate).mockClear();
  // Each test is a new user, because the mock remembers requests.
  userCount += 1;
  useSessionStore.setState(
    { status: 'signedIn', user: { id: `user-${userCount}`, email: 'maya@example.com' } },
    true,
  );
  queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <MembershipCardProvider holder={{ name: null, doneCount: 0, stepCount: 13 }}>
          <JoinGymScreen />
        </MembershipCardProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
  await screen.findByRole('header', { name: 'Join your gym' });
});
afterEach(() => {
  jest.restoreAllMocks();
  queryClient.clear();
});

describe('typing the codes', () => {
  it('fills one code after the other', async () => {
    await typeCodes('04270163');
    expect(valueOf('Gym code')).toBe('0427');
    expect(valueOf('MEM code')).toBe('0163');

    await press('Delete');
    expect(valueOf('MEM code')).toBe('016');
  });

  it('takes a pasted code', async () => {
    await fireEvent.changeText(screen.getByLabelText('MEM code'), 'mem-0163');
    expect(valueOf('MEM code')).toBe('0163');
  });

  it('types into the code that was tapped', async () => {
    await fireEvent(screen.getByLabelText('MEM code'), 'focus');
    await typeCodes('01');
    expect(valueOf('Gym code')).toBe('');
    expect(valueOf('MEM code')).toBe('01');
  });
});

describe('when it can’t be sent', () => {
  it('asks for missing digits, until one is typed', async () => {
    const sendSpy = jest.spyOn(joinRequestApi, 'send');
    await typeCodes('042701');
    await press('Send request');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter all 4 digits after MEM-.');
    expect(sendSpy).not.toHaveBeenCalled();

    await press('6');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    ['0000', NO_MATCH],
    ['0001', 'This code is already linked to another account. Ask your gym to check it.'],
    ['0002', 'This gym isn’t taking requests in the app right now. Ask at the front desk.'],
    ['0005', 'Something went wrong on our side. Please try again.'],
  ])('explains gym code %s and keeps the codes', async (gymCode, message) => {
    await send(gymCode, '0163');
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(valueOf('Gym code')).toBe(gymCode);
    expect(valueOf('MEM code')).toBe('0163');
    expect(button('Skip for now')).toBeOnTheScreen();
  });

  it('offers another try while offline', async () => {
    await send('0004', '0163');
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('counts down after too many attempts', async () => {
    await send('0003', '0163');
    expect(await screen.findByRole('button', { name: /^Try again in 0:\d\d$/ })).toBeDisabled();
  });
});

it('sends once, and hides "Skip for now" while sending', async () => {
  let reply = () => {};
  const sendSpy = jest.spyOn(joinRequestApi, 'send').mockImplementation(
    () =>
      new Promise((_, reject) => {
        reply = () => reject(new AppError('SERVER', 'x'));
      }),
  );
  await typeCodes('04270163');
  const sendButton = button('Send request');
  await act(async () => {
    void fireEvent.press(sendButton);
    void fireEvent.press(sendButton);
  });
  expect(sendSpy).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(button('Send request')).toBeBusy());
  expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();

  await act(async () => reply());
  expect(await screen.findByRole('button', { name: 'Skip for now' })).toBeOnTheScreen();
});

it('never shows the name of the gym before the request is accepted', async () => {
  await send('0000', '0163');
  await screen.findByRole('alert');
  expect(screen.queryByText(/Iron Temple/, { includeHiddenElements: true })).toBeNull();
});

describe('after sending', () => {
  it('shows an approval, and goes on to the questions', async () => {
    await send('0427', '0163');
    await waitForApprovalPage();
    expect(screen.getByLabelText(/^Your card for Iron Temple Fitness/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();

    await press('Check again');
    expect(await screen.findByRole('header', { name: 'You’re in' })).toBeOnTheScreen();
    await press('Set up my profile');
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/profile-setup/[step]',
      params: { step: 'name' },
    });
  });

  it('shows the message of the gym, and keeps the codes for a new request', async () => {
    await send('0427', '0001');
    await waitForApprovalPage();
    await press('Check again');
    expect(await screen.findByText(/belongs to someone else/)).toBeOnTheScreen();

    await press('Send a new request');
    expect(valueOf('Gym code')).toBe('0427');
    expect(valueOf('MEM code')).toBe('0001');
  });

  it('says so when there is no answer yet, or no connection', async () => {
    await send('0427', '0002');
    await waitForApprovalPage();
    await press('Check again');
    expect(await screen.findByText(/^No answer yet/)).toBeOnTheScreen();

    jest.spyOn(joinRequestApi, 'fetch').mockRejectedValue(new AppError('NETWORK', 'x'));
    await press('Check again');
    expect(await screen.findByText(/^You’re offline/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Waiting for approval' })).toBeOnTheScreen();
  });

  it('cancels only after asking', async () => {
    await send('0427', '0002');
    await waitForApprovalPage();
    await press('Cancel request');
    await press('Keep request');
    expect(screen.queryByText('Cancel this request?')).toBeNull();

    await press('Cancel request');
    const [, confirm] = screen.getAllByRole('button', { name: 'Cancel request' });
    if (!confirm) throw new Error('The sheet has no button');
    await fireEvent.press(confirm);
    expect(await screen.findByRole('header', { name: 'Join your gym' })).toBeOnTheScreen();
    expect(valueOf('Gym code')).toBe('0427');
  });

  it('keeps asking when cancelling fails', async () => {
    await send('0427', '0003');
    await waitForApprovalPage();
    await press('Cancel request');
    const [, confirm] = screen.getAllByRole('button', { name: 'Cancel request' });
    if (!confirm) throw new Error('The sheet has no button');
    await fireEvent.press(confirm);
    expect(await screen.findByText(/^We couldn’t cancel/)).toBeOnTheScreen();
    await waitFor(() => expect(button('Try again')).toBeEnabled());
  });
});
