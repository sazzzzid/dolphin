/** The app is only in English so far. This locale writes the day before the month. */
const LOCALE = 'en-IN';

/** Such as "Friday, 8 January", in the time zone of the phone. */
export function formatDayAndDate(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

/** Such as "13 Mar 2027". */
export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
