import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { AppError } from '@/core/errors';

import { acceptSaves, mockSave, readStored, renderQuestion } from './renderQuestion';

import type { ProfileAnswers } from '@/features/profile';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), setParams: jest.fn() },
  useIsFocused: () => true,
  useNavigationContainerRef: () => ({ getRootState: () => undefined }),
}));

const TAP_PAUSE_MS = 400;
let nowMs = 1_800_000_000_000;

const header = (name: string | RegExp) => screen.findByRole('header', { name });
const press = (name: string, role: 'button' | 'radio' | 'checkbox' = 'button') =>
  fireEvent.press(screen.getByRole(role, { name }));
/** Taps the main button as someone who looks at the page first. */
const pressMain = async (name = 'Continue') => {
  nowMs += TAP_PAUSE_MS;
  await press(name);
};
const refuse = (...fields: string[]) =>
  mockSave.mockImplementationOnce(async () => {
    throw new AppError('VALIDATION', 'Test', {
      fieldErrors: Object.fromEntries(fields.map((field) => [field, 'secret backend text'])),
    });
  });
const typeWeight = async (label: string, text: string) => {
  const field = () => screen.getByLabelText(label);
  await fireEvent(field(), 'focus');
  await fireEvent.changeText(field(), text);
};

/** Complete, as the backend writes it. */
const SAVED = {
  name: 'Maya Rao',
  goal: 'lose_fat',
  birthDate: '1998-03-14',
  sex: 'female',
  heightCm: 172,
  weightKg: 72.5,
  targetWeightKg: 67.5,
  weeklyPaceKg: 0.5,
  experience: 'beginner',
  trainingDays: 4,
  workoutMinutes: 60,
  activity: 'sitting',
  interests: [],
  health: [],
  isComplete: true,
};

beforeEach(() => {
  jest.spyOn(Date, 'now').mockImplementation(() => nowMs);
  mockSave.mockReset();
});
afterEach(() => jest.restoreAllMocks());

describe('"Continue"', () => {
  it('does not wait for the backend, and sends later answers after the first', async () => {
    let finish = () => {};
    mockSave.mockImplementationOnce(
      (body) => new Promise((resolve) => (finish = () => resolve({ ...SAVED, ...body }))),
    );
    await renderQuestion('activity', { saved: { ...SAVED, activity: null, interests: null } });
    await press('On my feet. Shop work, teaching or lots of walking', 'radio');
    await pressMain();
    await header('What do you enjoy?');
    await press('Yoga', 'checkbox');
    await pressMain();
    await header('Any injuries or health conditions?');
    expect(mockSave.mock.calls).toEqual([[{ activity: 'on_feet' }]]);
    expect(readStored().answers).toEqual({ activity: 'onFeet', interests: ['yoga'] });

    acceptSaves(SAVED);
    await act(async () => finish());
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(2));
    expect(mockSave).toHaveBeenLastCalledWith({ interests: ['yoga'] });
    await waitFor(() => expect(readStored()).toBeNull());
  });

  it('sends one request for two fast taps', async () => {
    acceptSaves(SAVED);
    await renderQuestion('sex', { saved: { ...SAVED, sex: null } });
    await press('Male', 'radio');
    await pressMain();
    await press('Continue');
    await act(async () => {});
    expect(mockSave.mock.calls).toEqual([[{ sex: 'male' }]]);
  });

  it('sends nothing for an answer that has not changed', async () => {
    await renderQuestion('health', { saved: { ...SAVED, health: ['knee'] } });
    await pressMain();
    await header('Check your details');
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('saves "nothing picked" as an answer', async () => {
    acceptSaves(SAVED);
    await renderQuestion('health', { saved: { ...SAVED, health: null } });
    await pressMain();
    expect(await screen.findByRole('button', { name: 'Health: None picked' })).toBeOnTheScreen();
    expect(mockSave).toHaveBeenCalledWith({ health: [] });
  });

  it('keeps the exact height in feet, and lets the backend round it', async () => {
    acceptSaves(SAVED);
    await renderQuestion('height', { saved: { ...SAVED, heightCm: null } });
    await press('Feet and inches', 'radio');
    await fireEvent.changeText(await screen.findByLabelText('Feet'), '5');
    await fireEvent.changeText(screen.getByLabelText('Inches'), '6');
    await pressMain();
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave.mock.calls[0]?.[0].heightCm).toBeCloseTo(167.64, 5);
  });
});

it('saves a changed answer when going back during another save', async () => {
  let finish = () => {};
  mockSave.mockImplementationOnce(
    (body) => new Promise((resolve) => (finish = () => resolve({ ...SAVED, ...body }))),
  );
  await renderQuestion('experience', { saved: { ...SAVED, goal: 'stay_fit', experience: null } });
  await press('Advanced. Training regularly for over 2 years', 'radio');
  await pressMain();
  await header('How many days a week can you train?');
  await press('6 days', 'radio');
  await press('Back');
  await header('How much have you trained?');
  expect(
    screen.getByRole('radio', { name: 'Advanced. Training regularly for over 2 years' }),
  ).toBeChecked();
  acceptSaves(SAVED);
  await act(async () => finish());
  await waitFor(() => expect(mockSave).toHaveBeenLastCalledWith({ trainingDays: 6 }));
});

describe('a refused answer', () => {
  it('is asked again with the next "Continue", with an error and what was given', async () => {
    refuse('birthDate');
    acceptSaves({ ...SAVED, birthDate: null });
    await renderQuestion('birth-date', { saved: { ...SAVED, birthDate: null, sex: null } });
    await pressMain();
    await header('What’s your sex?');
    // Nobody is interrupted while they answer.
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'What’s your sex?' })).toBeOnTheScreen();

    await press('Female', 'radio');
    await pressMain();
    await header('When were you born?');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You need to be at least 18 years old.',
    );
    expect(screen.queryByText(/secret backend text/)).toBeNull();
    await waitFor(() => expect(mockSave).toHaveBeenLastCalledWith({ sex: 'female' }));

    // The same again only explains it again.
    const { length } = mockSave.mock.calls;
    await pressMain();
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'When were you born?' })).toBeOnTheScreen();
    expect(mockSave).toHaveBeenCalledTimes(length);

    await fireEvent(screen.getByLabelText('Year'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    await pressMain();
    await header('Check your details');
    await waitFor(() => expect(mockSave).toHaveBeenLastCalledWith({ birthDate: '1997-03-14' }));
  });

  it('opens at once from "Check your details", and only once', async () => {
    refuse('health.0');
    acceptSaves(SAVED);
    await renderQuestion('health', { saved: { ...SAVED, health: null } });
    await press('Knee', 'checkbox');
    await pressMain();
    expect(await header('Any injuries or health conditions?')).toBeOnTheScreen();
    expect(await screen.findByRole('alert')).toHaveTextContent(/wasn’t accepted/);
    expect(screen.getByRole('checkbox', { name: 'Knee' })).toBeChecked();

    await press('Back');
    await header('Check your details');
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByRole('header', { name: 'Check your details' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Health: Not set' })).toBeOnTheScreen();
  });
});

describe('the end of setup', () => {
  const FAILED = 'Not saved yet. Your answers are on this phone.';

  it('says that answers are not saved, on both pages, and tries again', async () => {
    const answers: ProfileAnswers = { health: ['knee'] };
    await renderQuestion('details', { saved: { ...SAVED, health: null }, answers });
    expect(await screen.findByText(FAILED)).toBeOnTheScreen();
    await pressMain('See my plan');
    await screen.findByRole('header', { name: /^Your plan is ready/ }, { timeout: 3_000 });
    expect(screen.getByText(FAILED)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Go to Home' })).toBeEnabled();

    acceptSaves(SAVED);
    await press('Try again');
    await waitFor(() => expect(screen.queryByText(FAILED)).toBeNull());
    expect(readStored()).toBeNull();
  });

  it('has nothing to say when everything is saved', async () => {
    await renderQuestion('details', { saved: SAVED });
    expect(screen.queryByText(/saved/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('says that it is saving, once that takes long', async () => {
    mockSave.mockImplementation(() => new Promise(() => {}));
    await renderQuestion('details', { saved: SAVED, answers: { name: 'Maya' } });
    expect(screen.queryByText('Saving your answers…')).toBeNull();
    expect(await screen.findByText('Saving your answers…')).toBeOnTheScreen();
  });

  it('offers no retry while it has to wait', async () => {
    mockSave.mockRejectedValue(new AppError('RATE_LIMITED', 'Test', { retryAfterSec: 900 }));
    await renderQuestion('details', { saved: SAVED, answers: { name: 'Maya' } });
    expect(await screen.findByText(/^Not saved yet\. We’ll try again/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe('changing the goal from "Check your details"', () => {
  const change = async (from: string, to: string) => {
    await press(`Main goal: ${from}`);
    await header(/main goal/);
    await press(to, 'radio');
    await pressMain();
  };

  it('and back while offline keeps the target', async () => {
    await renderQuestion('details', { saved: SAVED });
    await change('Lose fat', 'Stay fit');
    await screen.findByRole('button', { name: 'Main goal: Stay fit' });
    expect(screen.queryByRole('button', { name: /^Target weight/ })).toBeNull();
    await change('Stay fit', 'Lose fat');
    expect(await screen.findByRole('button', { name: 'Target weight: 67.5 kg' })).toBeOnTheScreen();
  });

  it('and back while online asks for a new target, because the backend cleared it', async () => {
    mockSave.mockImplementationOnce(async (body) => ({
      ...SAVED,
      ...body,
      targetWeightKg: null,
      weeklyPaceKg: null,
    }));
    await renderQuestion('details', { saved: SAVED });
    await change('Lose fat', 'Stay fit');
    await screen.findByRole('button', { name: 'Main goal: Stay fit' });
    await waitFor(() => expect(readStored()).toBeNull());
    await change('Stay fit', 'Lose fat');
    expect(await header('Set your target')).toBeOnTheScreen();
  });
});

describe('the target', () => {
  it.each([
    ['lose_fat', 30, '30 kg is the lowest weight'],
    ['build_muscle', 200, '200 kg is the highest weight'],
  ])(
    'explains that %s has none at %d kg, and offers another goal',
    async (goal, weightKg, text) => {
      await renderQuestion('target', {
        saved: { ...SAVED, goal, weightKg, targetWeightKg: null, weeklyPaceKg: null },
      });
      expect(screen.getByText(new RegExp(`^${text}`))).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
      await pressMain('Change goal');
      await header(/main goal/);
      await press('Stay fit', 'radio');
      await pressMain();
      expect(await header('Check your details')).toBeOnTheScreen();
    },
  );

  it.each([
    ['lose_fat', 30.5, '30.0'],
    ['build_muscle', 199.5, '200.0'],
  ])('still works for %s at %d kg', async (goal, weightKg, first) => {
    await renderQuestion('target', {
      saved: { ...SAVED, goal, weightKg, targetWeightKg: null, weeklyPaceKg: null },
    });
    expect(screen.getByLabelText('Target weight in kilograms').props.value).toBe(first);
    await pressMain();
    expect(await header('How much have you trained?')).toBeOnTheScreen();
  });

  it.each([
    ['72.3', null],
    ['72.4', null],
    ['72.2', 72],
  ])('is compared after rounding: %s under 72.5 kg', async (typed, sent) => {
    acceptSaves(SAVED);
    await renderQuestion('target', {
      saved: { ...SAVED, targetWeightKg: null, weeklyPaceKg: null },
    });
    await typeWeight('Target weight in kilograms', typed);
    await pressMain();
    if (sent === null) {
      expect(
        await screen.findByText('To lose fat, pick a target under 72.5 kg.'),
      ).toBeOnTheScreen();
      expect(mockSave).not.toHaveBeenCalled();
    } else {
      await waitFor(() =>
        expect(mockSave).toHaveBeenCalledWith({ targetWeightKg: sent, weeklyPaceKg: 0.5 }),
      );
    }
  });
});

it.each(['Maya\nRao', '\u200b\u200b', 'Maya\u0007', 'Maya \ud83d'])(
  'explains a name that the backend would refuse: %j',
  async (name) => {
    await renderQuestion('name');
    await fireEvent.changeText(screen.getByLabelText('Name'), name);
    await pressMain();
    expect(await screen.findByText(/visible characters, on one line/)).toBeOnTheScreen();
    expect(mockSave).not.toHaveBeenCalled();
  },
);

it('accepts names with emoji and joined letters', async () => {
  acceptSaves();
  await renderQuestion('name');
  await fireEvent.changeText(screen.getByLabelText('Name'), 'मायà 💪🏽 O’Neil');
  await pressMain();
  await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
});

describe('going back', () => {
  it('from health sends nothing, because only "Continue" is the consent', async () => {
    acceptSaves(SAVED);
    await renderQuestion('health', { saved: { ...SAVED, health: null } });
    await press('Heart condition', 'checkbox');
    await press('Back');
    await header('What do you enjoy?');
    await act(async () => {});
    expect(mockSave).not.toHaveBeenCalled();
    expect(readStored()).toBeNull();
  });

  it('goes to the question before, also after a refused answer was corrected halfway', async () => {
    const saved = { ...SAVED, birthDate: null, sex: null, heightCm: null, health: null };
    refuse('birthDate');
    acceptSaves(saved);
    await renderQuestion('birth-date', { saved });
    await pressMain();
    await header('What’s your sex?');
    await press('Female', 'radio');
    await pressMain();
    await header('When were you born?');
    await fireEvent(screen.getByLabelText('Year'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    await pressMain();
    await header('How tall are you?');
    await press('Back');
    expect(await header('What’s your sex?')).toBeOnTheScreen();
  });

  it('from a refused question halfway does not open "Check your details"', async () => {
    const saved = { ...SAVED, birthDate: null, sex: null, health: null };
    refuse('birthDate');
    acceptSaves(saved);
    await renderQuestion('birth-date', { saved });
    await pressMain();
    await header('What’s your sex?');
    await press('Female', 'radio');
    await pressMain();
    await header('When were you born?');
    await press('Back');
    expect(await header(/main goal/)).toBeOnTheScreen();
  });
});

it('can correct a refused birth date that is not on the wheel', async () => {
  await renderQuestion('birth-date', { saved: SAVED, answers: { birthDate: '2024-05-06' } });
  const year = () => screen.getByLabelText('Year').props.accessibilityValue.text;
  const newest = String(new Date().getFullYear() - 18);
  expect(year()).toBe(newest);
  await fireEvent(screen.getByLabelText('Year'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(year()).toBe(String(Number(newest) - 1));
});
