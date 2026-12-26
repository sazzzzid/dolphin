import { formatDayAndDate } from '../format/date';

it.each([
  [new Date(2027, 0, 8), 'Friday, 8 January'],
  [new Date(2026, 11, 31, 23, 59), 'Thursday, 31 December'],
])('names the day and the date', (date, expected) => {
  expect(formatDayAndDate(date)).toBe(expected);
});
