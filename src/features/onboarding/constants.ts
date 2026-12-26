import { CM_PER_IN, type HeightUnit, IN_PER_FT } from '@/shared/utils';

import type { RulerScale } from './types/ruler.types';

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

export const MIN_AGE_YEARS = 18;
/** Decides the first year that can be picked. */
export const MAX_AGE_YEARS = 120;

/** Where the wheels start, as in the design. */
export const FIRST_SHOWN_BIRTH_DATE = { day: 14, month: 3, year: 1998 } as const;

export const WHEEL_ROW_HEIGHT = 56;
/** The band is in the middle, with this many rows above and below it. */
export const WHEEL_ROWS_BESIDE_BAND = 2;

export const MIN_HEIGHT_CM = 120;
export const MAX_HEIGHT_CM = 220;
/** Where the ruler starts, as in the design. */
export const FIRST_SHOWN_HEIGHT_CM = 172;

export const HEIGHT_SCALE: Record<HeightUnit, RulerScale> = {
  cm: {
    min: MIN_HEIGHT_CM,
    max: MAX_HEIGHT_CM,
    step: 10,
    middleEvery: 5,
    labelEvery: 10,
    toLabel: String,
  },
  // In inches. Only whole ones that are inside the range.
  ft: {
    min: Math.ceil(MIN_HEIGHT_CM / CM_PER_IN),
    max: Math.floor(MAX_HEIGHT_CM / CM_PER_IN),
    step: 16,
    middleEvery: IN_PER_FT / 2,
    labelEvery: IN_PER_FT,
    toLabel: (inches) => `${inches / IN_PER_FT} ft`,
  },
};

export const MIN_WEIGHT_KG = 30;
export const MAX_WEIGHT_KG = 200;
/** The ruler counts half kilos, because it only knows whole numbers. */
export const LINES_PER_KG = 2;
export const WEIGHT_SCALE: RulerScale = {
  min: MIN_WEIGHT_KG * LINES_PER_KG,
  max: MAX_WEIGHT_KG * LINES_PER_KG,
  step: 12,
  middleEvery: 5,
  labelEvery: 10,
  toLabel: (halfKilos) => String(halfKilos / LINES_PER_KG),
};
/** Where the ruler starts, as in the design. */
export const FIRST_SHOWN_WEIGHT_KG = 72.5;
/** How far from today's weight the target starts. */
export const FIRST_SHOWN_WEIGHT_CHANGE_KG = 5;

export const PACE_SCALE = { min: 0.25, max: 1, step: 0.25 } as const;
export const FIRST_SHOWN_PACE_KG = 0.5;

export const WORKOUT_SCALE = { min: 15, max: 120, step: 15 } as const;
export const FIRST_SHOWN_WORKOUT_MINUTES = 60;

export const DAYS_PER_WEEK = 7;

/** The membership card at the top of the questions. */
export const SMALL_CARD_WIDTH = 56;
