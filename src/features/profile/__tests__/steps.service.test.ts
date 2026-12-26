import { findStep, getOpenStep, getProfileStart } from '../services/steps.service';

import type { ProfileAnswers } from '../schemas/answers.schema';

const ALL: ProfileAnswers = {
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
  workoutMinutes: 60,
  activity: 'sitting',
  interests: [],
  health: [],
};
const start = (answers: ProfileAnswers, { isComplete = false, hasUnsaved = false } = {}) =>
  getProfileStart({ answers, isComplete }, answers, hasUnsaved);

describe('where to go on', () => {
  it('is Home once the backend has everything', () => {
    expect(start(ALL, { isComplete: true })).toEqual({ page: 'home' });
  });

  it('is the gym page before the first answer', () => {
    expect(start({})).toEqual({ page: 'gym' });
  });

  it.each<[string, ProfileAnswers, string]>([
    ['the first gap', { ...ALL, sex: undefined, activity: undefined }, 'sex'],
    ['the start, when only a later answer exists', { interests: [] }, 'name'],
    ['a target that a new goal needs', { ...ALL, goal: 'buildMuscle' }, 'target'],
    ['health, when it was never asked', { ...ALL, health: undefined }, 'health'],
  ])('is %s', (_name, answers, step) => {
    expect(start(answers)).toEqual({ page: 'setup', step });
  });

  it('is Home when only the last upload is missing', () => {
    expect(start(ALL, { hasUnsaved: true })).toEqual({ page: 'home' });
  });

  it('is the target when an unsaved goal made a complete profile incomplete', () => {
    expect(start({ ...ALL, goal: 'buildMuscle' }, { isComplete: true, hasUnsaved: true })).toEqual({
      page: 'setup',
      step: 'target',
    });
  });
});

it('counts empty lists as answers', () => {
  expect(getOpenStep(ALL)).toBeNull();
  expect(getOpenStep({ ...ALL, interests: undefined })).toBe('interests');
});

it('needs no target for the other goals', () => {
  expect(getOpenStep({ ...ALL, goal: 'stayFit', targetWeightKg: undefined })).toBeNull();
});

it('finds the first question of some answers', () => {
  expect(findStep(['weeklyPaceKg'])).toBe('target');
  expect(findStep(['health', 'birthDate'])).toBe('birth-date');
  expect(findStep([])).toBeNull();
});
