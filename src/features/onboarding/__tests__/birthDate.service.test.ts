import { birthDateStepFormSchema } from '../schemas/profileSetup.schema';
import {
  countDaysInMonth,
  toLocalPlainDate,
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
  expect(toLocalPlainDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  expect(toLocalPlainDate(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
});

describe('the birth date', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 5, 15, 12) }));
  afterEach(() => jest.useRealTimers());

  it.each([
    [{ day: 15, month: 6, year: 2026 }, true],
    [{ day: 16, month: 6, year: 2026 }, false],
    [{ day: 1, month: 7, year: 2026 }, false],
    [{ day: 31, month: 12, year: 2025 }, true],
  ])('%o is accepted: %s', (birthDate, isAccepted) => {
    expect(birthDateStepFormSchema.safeParse({ birthDate }).success).toBe(isAccepted);
  });
});
