import { formatDayAndDate, formatPlainDate, formatShortDate, listMonthNames } from '../format/date';

const locale = 'en-IN';

it.each([
  ['2027-01-08T12:00:00Z', 'UTC', 'Friday, 8 January'],
  ['2026-12-31T23:59:00Z', 'UTC', 'Thursday, 31 December'],
  // Already the next day in India, and still the day before in Los Angeles.
  ['2026-12-31T23:59:00Z', 'Asia/Kolkata', 'Friday, 1 January'],
  ['2026-12-31T03:00:00Z', 'America/Los_Angeles', 'Wednesday, 30 December'],
])('names the day and the date of %s in %s', (instant, timeZone, expected) => {
  expect(formatDayAndDate(new Date(instant), { locale, timeZone })).toBe(expected);
});

it('writes a short date in the given time zone', () => {
  const date = new Date('2027-03-12T20:00:00Z');
  expect(formatShortDate(date, { locale, timeZone: 'UTC' })).toBe('12 Mar 2027');
  expect(formatShortDate(date, { locale, timeZone: 'Asia/Kolkata' })).toBe('13 Mar 2027');
});

it.each([
  ['2026-12-31', '31 Dec 2026'],
  ['1998-03-01', '1 Mar 1998'],
  ['2008-02-29', '29 Feb 2008'],
])('writes the calendar date %s without a shift', (plainDate, expected) => {
  expect(formatPlainDate(plainDate, locale)).toBe(expected);
});

it('lists the months in order', () => {
  expect(listMonthNames(locale)).toEqual([
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]);
});
