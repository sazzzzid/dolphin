type InZone = { locale: string; timeZone: string };

/** Such as "Friday, 8 January". */
export function formatDayAndDate(date: Date, { locale, timeZone }: InZone): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(date);
}

/** Such as "13 Mar 2027". */
export function formatShortDate(date: Date, { locale, timeZone }: InZone): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(date);
}

/** The same for a calendar date, written as `YYYY-MM-DD`. It is the same day in every time zone. */
export function formatPlainDate(plainDate: string, locale: string): string {
  const [year = 0, month = 1, day = 1] = plainDate.split('-').map(Number);
  return formatShortDate(new Date(Date.UTC(year, month - 1, day)), { locale, timeZone: 'UTC' });
}

/** From January to December. */
export function listMonthNames(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, month) =>
    format.format(new Date(Date.UTC(2026, month, 1))),
  );
}
