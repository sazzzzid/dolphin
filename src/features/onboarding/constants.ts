/** Read from the bar in the designs of the first three steps. Update it when all steps are known. */
export const PROFILE_SETUP_STEP_COUNT = 13;

export const MONTH_NAMES = [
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
] as const;

/** Decides the first year that can be picked. */
export const MAX_AGE_YEARS = 120;

/** Where the wheels start, as in the design. */
export const FIRST_SHOWN_BIRTH_DATE = { day: 14, month: 3, year: 1998 } as const;

export const WHEEL_ROW_HEIGHT = 48;
/** The band is in the middle, with this many rows above and below it. */
export const WHEEL_ROWS_BESIDE_BAND = 2;
