import { type HeightUnit, splitInches, toWholeHeight } from '@/shared/utils';

import { HEIGHT_SCALE, MAX_HEIGHT_CM, MIN_HEIGHT_CM } from '../constants';
import type { Translate } from '../types/text.types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function isAllowedHeight(heightCm: number | null): boolean {
  return heightCm !== null && heightCm >= MIN_HEIGHT_CM && heightCm <= MAX_HEIGHT_CM;
}

/**
 * The height as a whole number, for the ruler and the typed number: centimetres, or inches for `ft`.
 * 220 cm would round up to 7 ft 3 in, which is over the limit, so it shows as 7 ft 2 in.
 */
export function toShownHeight(heightCm: number | null, unit: HeightUnit): number | null {
  if (heightCm === null) return null;
  const amount = toWholeHeight(heightCm, unit);
  const { min, max } = HEIGHT_SCALE[unit];
  return isAllowedHeight(heightCm) ? clamp(amount, min, max) : amount;
}

/** 172 cm, or 5 ft 8 in. Takes what `toShownHeight` gives. */
export function formatHeight(amount: number, unit: HeightUnit, t: Translate): string {
  return unit === 'cm'
    ? t('units:value.cm', { value: amount })
    : t('units:value.ftAndIn', splitInches(amount));
}

/** Another digit can still make it a height: 1 and 18 can become 180, but 95 never fits. */
function isUnfinished(amountCm: number): boolean {
  if (amountCm === 0) return true;
  return [10, 100].some(
    (factor) => amountCm * factor <= MAX_HEIGHT_CM && (amountCm + 1) * factor > MIN_HEIGHT_CM,
  );
}

/**
 * Where the ruler goes for a height. `null` leaves it where it is, so it doesn't run to its end and
 * back while someone types 1, 18, 180. A height off the ruler goes to the nearest end.
 */
export function toRulerValue(
  amount: number | null,
  unit: HeightUnit,
  isTyping: boolean,
): number | null {
  if (amount === null) return null;
  if (isTyping && unit === 'cm' && amount < MIN_HEIGHT_CM && isUnfinished(amount)) return null;
  const { min, max } = HEIGHT_SCALE[unit];
  return clamp(amount, min, max);
}
