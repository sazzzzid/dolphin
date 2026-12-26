/** How a height is shown. It is always stored in centimetres. */
export type HeightUnit = 'cm' | 'ft';

/** Exact, by definition. */
export const CM_PER_IN = 2.54;
export const IN_PER_FT = 12;

/** Whole centimetres, or whole inches when heights are shown in feet. For display only. */
export function toWholeHeight(heightCm: number, unit: HeightUnit): number {
  return Math.round(unit === 'cm' ? heightCm : heightCm / CM_PER_IN);
}

/** The opposite of `toWholeHeight`. Not rounded, so 5 ft 8 in stays 5 ft 8 in. */
export function fromWholeHeight(amount: number, unit: HeightUnit): number {
  return unit === 'cm' ? amount : amount * CM_PER_IN;
}

export function splitInches(totalInches: number): { feet: number; inches: number } {
  return { feet: Math.floor(totalInches / IN_PER_FT), inches: totalInches % IN_PER_FT };
}

/** 172 cm, or 5 ft 8 in. Takes what `toWholeHeight` gives. */
export function formatHeight(amount: number, unit: HeightUnit): string {
  if (unit === 'cm') return `${amount} cm`;
  const { feet, inches } = splitInches(amount);
  return `${feet} ft ${inches} in`;
}
