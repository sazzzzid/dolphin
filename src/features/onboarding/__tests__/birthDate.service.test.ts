import { birthDateStepFormSchema } from '../schemas/profileSetup.schema';
import {
  countDaysInMonth,
  fromPlainDate,
  getLatestBirthDate,
  toPlainDate,
  withExistingDay,
} from '../services/birthDate.service';

it.each([
  [2, 1998, 28],
  [2, 2000, 29],
  [2, 1900, 28],
  [4, 1998, 30],
  [12, 1998, 31],
])('counts the days of month %i in %i', (month, year, days) => {
  expect(countDaysInMonth({ month, year })).toBe(days);
});

it('moves a day that does not exist to the last one of the month', () => {
  expect(withExistingDay({ day: 31, month: 2, year: 1998 }).day).toBe(28);
  expect(withExistingDay({ day: 14, month: 2, year: 1998 }).day).toBe(14);
});

it('writes a plain date, also when the wheel is still on a day that does not exist', () => {
  expect(toPlainDate({ day: 4, month: 3, year: 1998 })).toBe('1998-03-04');
  expect(toPlainDate({ day: 31, month: 4, year: 1998 })).toBe('1998-04-30');
});

it('takes the day from the phone’s own calendar, right up to midnight', () => {
  expect(getLatestBirthDate(new Date(2026, 11, 31, 23, 59))).toBe('2008-12-31');
  expect(getLatestBirthDate(new Date(2027, 0, 1, 0, 0))).toBe('2009-01-01');
});

it('reads a plain date back', () => {
  expect(fromPlainDate('1998-03-04')).toEqual({ day: 4, month: 3, year: 1998 });
});

describe('the minimum age of 18', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 5, 15, 12) }));
  afterEach(() => jest.useRealTimers());

  it.each([
    // Turns 18 today, and tomorrow.
    [{ day: 15, month: 6, year: 2008 }, true],
    [{ day: 16, month: 6, year: 2008 }, false],
    [{ day: 31, month: 12, year: 2007 }, true],
    [{ day: 1, month: 1, year: 2026 }, false],
  ])('%o is accepted: %s', (birthDate, isAccepted) => {
    expect(birthDateStepFormSchema.safeParse({ birthDate }).success).toBe(isAccepted);
  });
});
