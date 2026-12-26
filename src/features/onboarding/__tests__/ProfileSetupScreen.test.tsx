import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { readStored, renderQuestion, USER_ID } from './renderQuestion';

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
/** Taps "Continue" as someone who looks at each question first. */
const pressContinue = async () => {
  nowMs += TAP_PAUSE_MS;
  await press('Continue');
};
const move = (label: string, actionName: 'increment' | 'decrement') =>
  fireEvent(screen.getByLabelText(label), 'accessibilityAction', { nativeEvent: { actionName } });
const flying = (label: string) => screen.queryByText(label, { includeHiddenElements: true });

beforeEach(() => jest.spyOn(Date, 'now').mockImplementation(() => nowMs));
afterEach(() => jest.restoreAllMocks());

it('leads through all 13 questions, and keeps every answer on the phone', async () => {
  await renderQuestion('name');
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Maya Rao');
  await pressContinue();
  expect(await header('Nice to meet you, Maya. What’s your main goal?')).toBeOnTheScreen();
  await press('Lose fat', 'radio');
  await pressContinue();
  await header('When were you born?');
  await pressContinue();
  await header('What’s your sex?');
  await press('Female', 'radio');
  await pressContinue();
  await header('How tall are you?');
  await pressContinue();
  await header('What do you weigh now?');
  await pressContinue();
  await header('Set your target');
  await pressContinue();
  await header('How much have you trained?');
  await press('Beginner. New to the gym, or less than 6 months', 'radio');
  await pressContinue();
  await header('How many days a week can you train?');
  await press('4 days', 'radio');
  expect(screen.getByText('Leaves 3 days for rest.')).toBeOnTheScreen();
  await pressContinue();
  await header('How long is each workout?');
  await move('Workout length', 'decrement');
  await pressContinue();
  await header('How active is your day?');
  await press('Mostly sitting. Desk job, studying or driving', 'radio');
  await pressContinue();
  await header('What do you enjoy?');
  await press('Yoga', 'checkbox');
  await pressContinue();
  await header('Any injuries or health conditions?');
  await press('Knee', 'checkbox');
  await pressContinue();
  expect(await header('Check your details')).toBeOnTheScreen();

  await waitFor(() =>
    expect(readStored()).toEqual({
      userId: USER_ID,
      answers: {
        name: 'Maya Rao',
        goal: 'loseFat',
        birthDate: '1998-03-14',
        sex: 'female',
        heightCm: 172,
        weightKg: 72.5,
        targetWeightKg: 67.5,
        weeklyPaceKg: 0.5,
        experience: 'beginner',
        trainingDays: 4,
        workoutMinutes: 45,
        activity: 'sitting',
        interests: ['yoga'],
        health: ['knee'],
      },
    }),
  );
});

describe('the order of the questions', () => {
  it('skips the target for a goal without one, in both directions', async () => {
    await renderQuestion('weight', { answers: { goal: 'stayFit' } });
    await pressContinue();
    expect(await header('How much have you trained?')).toBeOnTheScreen();

    await press('Back');
    expect(await header('What do you weigh now?')).toBeOnTheScreen();
  });

  it('has no way back on the first question', async () => {
    await renderQuestion('name');
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('answers one question with a double tap, not two', async () => {
    await renderQuestion('height', { answers: { goal: 'stayFit' } });
    await pressContinue();
    await header('What do you weigh now?');
    await press('Continue');

    await act(async () => {});
    expect(screen.getByRole('header', { name: 'What do you weigh now?' })).toBeOnTheScreen();
  });
});

describe('answers that were given before', () => {
  it('are filled in again after a restart', async () => {
    await renderQuestion('goal', { answers: { name: 'Maya Rao', goal: 'stayFit' } });
    expect(screen.getByRole('radio', { name: 'Stay fit' })).toBeChecked();
  });

  it('are never shown to another user', async () => {
    await renderQuestion('name', { answers: { name: 'Maya Rao' }, storedFor: 'someone-else' });
    expect(screen.getByLabelText('Name').props.value).toBe('');
  });

  it('are kept when going back without "Continue"', async () => {
    await renderQuestion('goal', { answers: { name: 'Maya Rao' } });
    await press('Build muscle', 'radio');
    await press('Back');
    await header('What should we call you?');
    await waitFor(() => expect(readStored().answers.goal).toBe('buildMuscle'));
  });
});

describe('the name', () => {
  it('comes from the gym record when there is one', async () => {
    await renderQuestion('name', { gymRecordName: 'Maya Rao' });
    expect(screen.getByLabelText('Name').props.value).toBe('Maya Rao');
    expect(screen.getByText(/^Filled in from your gym’s record/)).toBeOnTheScreen();
  });

  it.each([
    ['', 'Enter your name.'],
    ['   ', 'Enter your name.'],
    ['a'.repeat(101), 'Use at most 100 characters.'],
  ])('refuses "%s"', async (name, message) => {
    await renderQuestion('name');
    expect(screen.queryByText(/gym’s record/)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Name'), name);
    await pressContinue();
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(router.setParams).not.toHaveBeenCalled();
  });
});

it.each([
  ['goal', 'Pick a goal to continue.'],
  ['sex', 'Pick an answer to continue.'],
  ['experience', 'Pick an answer to continue.'],
  ['training-days', 'Pick how many days to continue.'],
  ['activity', 'Pick an answer to continue.'],
] as const)('picks nothing for %s by itself, and asks for it', async (step, message) => {
  await renderQuestion(step);
  screen.getAllByRole('radio').forEach((each) => expect(each).not.toBeChecked());
  await pressContinue();
  expect(await screen.findByText(message)).toBeOnTheScreen();
  expect(router.setParams).not.toHaveBeenCalled();
});

describe('the weight', () => {
  const field = () => screen.getByLabelText('Weight in kilograms');

  it('can be moved and typed, in half kilos', async () => {
    await renderQuestion('weight');
    await move('Weight', 'increment');
    expect(field().props.value).toBe('73.0');

    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '80.');
    expect(field().props.value).toBe('80.');
    await fireEvent.changeText(field(), '80.3');
    await fireEvent(field(), 'blur');
    expect(field().props.value).toBe('80.5');
  });

  it.each(['', '29', '201'])('refuses "%s"', async (text) => {
    await renderQuestion('weight');
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), text);
    await pressContinue();
    expect(await screen.findByText('Enter a weight from 30 to 200 kg.')).toBeOnTheScreen();
  });
});

describe('the target', () => {
  it('explains how long it takes', async () => {
    await renderQuestion('target', { answers: { goal: 'loseFat', weightKg: 72.5 } });
    expect(screen.getByText('5 kg to lose')).toBeOnTheScreen();
    expect(screen.getByText('About 10 weeks at this pace.')).toBeOnTheScreen();

    await move('Weekly pace', 'increment');
    expect(screen.getByText('About 7 weeks at this pace.')).toBeOnTheScreen();
  });

  it('must fit the goal', async () => {
    await renderQuestion('target', {
      answers: { goal: 'buildMuscle', weightKg: 70, targetWeightKg: 70.5, weeklyPaceKg: 0.5 },
    });
    await move('Target weight', 'decrement');
    await pressContinue();
    expect(await screen.findByText('To build muscle, pick a target over 70 kg.')).toBeOnTheScreen();
  });

  it('starts again when an old one no longer fits', async () => {
    await renderQuestion('target', {
      answers: { goal: 'buildMuscle', weightKg: 70, targetWeightKg: 65, weeklyPaceKg: 0.5 },
    });
    expect(screen.getByLabelText('Target weight in kilograms').props.value).toBe('75.0');
  });
});

describe('health', () => {
  it('has two answers that stand alone', async () => {
    await renderQuestion('health');
    await press('Knee', 'checkbox');
    await press('None', 'checkbox');
    expect(screen.getByRole('checkbox', { name: 'Knee' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'None' })).toBeChecked();

    await press('Asthma', 'checkbox');
    expect(screen.getByRole('checkbox', { name: 'None' })).not.toBeChecked();
  });

  it('flies away as "Saved", while other answers show themselves', async () => {
    await renderQuestion('health');
    await press('Diabetes', 'checkbox');
    await pressContinue();
    await waitFor(() => expect(flying('Saved')).not.toBeNull());
    expect(screen.queryAllByText('Diabetes', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('can be left empty', async () => {
    await renderQuestion('health');
    await pressContinue();
    expect(await screen.findByRole('button', { name: 'Health: Not set' })).toBeOnTheScreen();
  });
});

describe('checking the details', () => {
  const ALL: ProfileAnswers = {
    name: 'Maya Rao',
    goal: 'loseFat',
    birthDate: '1998-03-14',
    sex: 'female',
    heightCm: 172,
    weightKg: 72.5,
    targetWeightKg: 67,
    weeklyPaceKg: 0.5,
    experience: 'beginner',
    trainingDays: 4,
    workoutMinutes: 60,
    activity: 'sitting',
    interests: ['yoga', 'boxing'],
    health: ['knee'],
  };
  const pressSeePlan = async () => {
    nowMs += TAP_PAUSE_MS;
    await press('See my plan');
  };

  it('lists every answer', async () => {
    await renderQuestion('details', { answers: ALL });
    [
      'Name: Maya Rao',
      'Main goal: Lose fat',
      'Date of birth: 14 Mar 1998',
      'Sex: Female',
      'Height: 172 cm',
      'Weight now: 72.5 kg',
      'Target weight: 67.0 kg',
      'Experience: Beginner',
      'Training days: 4 days',
      'Workout length: 60 min',
      'Daily activity: Mostly sitting',
      'Interests: 2 picked',
      'Health: Knee',
    ].forEach((name) => expect(screen.getByRole('button', { name })).toBeOnTheScreen());
  });

  it('has no target for a goal without one', async () => {
    await renderQuestion('details', { answers: { ...ALL, goal: 'stayFit' } });
    expect(screen.queryByText('Target weight')).toBeNull();
  });

  it.each(['Continue', 'Back'])('opens a question, and %s returns to the list', async (button) => {
    await renderQuestion('details', { answers: ALL });
    await press('Training days: 4 days');
    await header('How many days a week can you train?');
    await press('6 days', 'radio');
    nowMs += TAP_PAUSE_MS;
    await press(button);
    expect(await screen.findByRole('button', { name: 'Training days: 6 days' })).toBeOnTheScreen();
  });

  it('asks for a new target when the goal changes', async () => {
    await renderQuestion('details', { answers: ALL });
    await press('Main goal: Lose fat');
    await header(/main goal/);
    await press('Build muscle', 'radio');
    await pressContinue();
    await header('Set your target');
    await pressContinue();
    expect(await screen.findByRole('button', { name: 'Target weight: 77.5 kg' })).toBeOnTheScreen();
  });

  it('asks for a missing answer before the plan', async () => {
    await renderQuestion('details', { answers: { ...ALL, sex: undefined } });
    await pressSeePlan();
    expect(await header('What’s your sex?')).toBeOnTheScreen();
  });

  it('leads to the plan, and then to Home', async () => {
    await renderQuestion('details', { answers: ALL });
    await pressSeePlan();
    expect(
      await screen.findByRole('header', { name: 'Your plan is ready, Maya' }, { timeout: 3000 }),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText('4 × 60 days × minutes. Lose fat, beginner level'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^67\.0 kg by .+\. 0\.5 kg a week$/)).toBeOnTheScreen();

    await press('Go to Home');
    expect(router.navigate).toHaveBeenCalledWith('/home');
  });

  it('shows no target weight in the plan for a goal without one', async () => {
    await renderQuestion('plan', { answers: { ...ALL, goal: 'stayFit' } });
    expect(screen.queryByText(/^kg by/)).toBeNull();
  });
});
