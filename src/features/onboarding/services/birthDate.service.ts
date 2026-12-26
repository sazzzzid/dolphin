/** `month` counts from 1. The day may not exist, such as 31 February, while a wheel is turning. */
export type BirthDate = { day: number; month: number; year: number };

export function countDaysInMonth({ month, year }: Omit<BirthDate, 'day'>): number {
  // Day 0 of the next month is the last day of this one.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Turns a day that does not exist into the last one of that month: 31 February becomes 28. */
export function withExistingDay(date: BirthDate): BirthDate {
  return { ...date, day: Math.min(date.day, countDaysInMonth(date)) };
}

/** Writes the date as `YYYY-MM-DD`. No time zone is involved, so the day can't shift. */
export function toPlainDate(date: BirthDate): string {
  const { day, month, year } = withExistingDay(date);
  const pad = (value: number, length: number) => String(value).padStart(length, '0');
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** The calendar day on this phone, as `YYYY-MM-DD`. */
export function toLocalPlainDate(now: Date): string {
  return toPlainDate({
    day: now.getDate(),
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
}
