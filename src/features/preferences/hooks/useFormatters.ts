import { useState } from 'react';

import { useTranslation } from 'react-i18next';

import { formatDayAndDate, formatPlainDate, formatShortDate, listMonthNames } from '@/shared/utils';

/** English as it is written in India, with the day before the month. */
const LOCALE: Partial<Record<string, string>> = { en: 'en-IN' };

type Formatters = {
  /** Such as "Friday, 8 January", in the time zone of the phone. */
  dayAndDate: (date: Date) => string;
  /** Such as "13 Mar 2027", in the time zone of the phone. */
  shortDate: (date: Date) => string;
  /** The same for a calendar date, written as `YYYY-MM-DD`. */
  plainDate: (plainDate: string) => string;
  monthNames: () => string[];
};

/** Writes dates in the language of the app. */
export function useFormatters(): Formatters {
  const { i18n } = useTranslation();
  const [timeZone] = useState(() => new Intl.DateTimeFormat().resolvedOptions().timeZone);
  const locale = LOCALE[i18n.language] ?? i18n.language;

  return {
    dayAndDate: (date) => formatDayAndDate(date, { locale, timeZone }),
    shortDate: (date) => formatShortDate(date, { locale, timeZone }),
    plainDate: (plainDate) => formatPlainDate(plainDate, locale),
    monthNames: () => listMonthNames(locale),
  };
}
