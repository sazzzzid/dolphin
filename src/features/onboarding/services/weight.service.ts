import {
  FIRST_SHOWN_WEIGHT_CHANGE_KG,
  LINES_PER_KG,
  MAX_WEIGHT_KG,
  MIN_WEIGHT_KG,
  WEIGHT_SCALE,
} from '../constants';

import type { Goal } from '@/features/profile';
import type { Translate } from '../types/text.types';

const DAYS_PER_WEEK = 7;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export function isAllowedWeight(weightKg: number | null): weightKg is number {
  return weightKg !== null && weightKg >= MIN_WEIGHT_KG && weightKg <= MAX_WEIGHT_KG;
}

/** 72.5 or 67.0, as in the design. */
export const formatWeight = (weightKg: number): string => weightKg.toFixed(1);

/** Such as "72.5 kg". */
export const formatKilos = (weightKg: number, t: Translate): string =>
  t('units:value.kg', { value: formatWeight(weightKg) });

export const toNearestHalf = (weightKg: number): number =>
  Math.round(weightKg * LINES_PER_KG) / LINES_PER_KG;

/** Keeps what can become a weight: up to three digits, and one after the point. */
export function toWeightText(before: string, after: string): string {
  const text = after.replace(',', '.');
  return /^\d{0,3}(\.\d?)?$/.test(text) ? text : before;
}

/** `null` while there is no number yet. */
export function parseWeight(text: string): number | null {
  const weightKg = Number.parseFloat(text);
  return Number.isFinite(weightKg) ? weightKg : null;
}

/** Another digit can still make it a weight: 7 can become 72, and 1 can become 120. */
const isUnfinished = (weightKg: number): boolean => weightKg * 10 <= MAX_WEIGHT_KG + 9;

/** The line of the ruler. `null` leaves it where it is, such as while a number is half typed. */
export function toWeightLine(weightKg: number | null, isTyping: boolean): number | null {
  if (weightKg === null) return null;
  if (isTyping && weightKg < MIN_WEIGHT_KG && isUnfinished(weightKg)) return null;
  return clamp(Math.round(weightKg * LINES_PER_KG), WEIGHT_SCALE.min, WEIGHT_SCALE.max);
}

/** Where the target starts: a bit lighter to lose fat, a bit heavier to build muscle. */
export function getFirstTarget(goal: Goal, weightKg: number): number {
  const change = goal === 'loseFat' ? -FIRST_SHOWN_WEIGHT_CHANGE_KG : FIRST_SHOWN_WEIGHT_CHANGE_KG;
  return clamp(toNearestHalf(weightKg + change), MIN_WEIGHT_KG, MAX_WEIGHT_KG);
}

/** `false` at the lowest weight for losing fat, and at the highest one for building muscle. */
export function hasPossibleTarget(goal: Goal, weightKg: number): boolean {
  return goal === 'loseFat' ? weightKg > MIN_WEIGHT_KG : weightKg < MAX_WEIGHT_KG;
}

export type WeightPlan = { changeKg: number; weeks: number; date: Date };

/** How long the way to the target takes at a weekly pace. */
export function planWeight(
  {
    weightKg,
    targetWeightKg,
    weeklyPaceKg,
  }: Record<'weightKg' | 'targetWeightKg' | 'weeklyPaceKg', number>,
  now: Date,
): WeightPlan {
  const changeKg = Math.round((targetWeightKg - weightKg) * 10) / 10;
  const weeks = Math.ceil(Math.abs(changeKg) / weeklyPaceKg);
  const date = new Date(now);
  date.setDate(date.getDate() + weeks * DAYS_PER_WEEK);
  return { changeKg, weeks, date };
}
