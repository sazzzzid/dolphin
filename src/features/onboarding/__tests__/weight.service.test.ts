import {
  getFirstTarget,
  parseWeight,
  planWeight,
  toWeightLine,
  toWeightText,
} from '../services/weight.service';

it.each([
  ['72', '72.', '72.'],
  ['72.', '72.5', '72.5'],
  ['72.5', '72.55', '72.5'],
  ['72', '72,', '72.'],
  ['200', '2005', '200'],
  ['72', '72x', '72'],
  ['72', '', ''],
])('turns "%s" → "%s" into "%s"', (before, after, expected) => {
  expect(toWeightText(before, after)).toBe(expected);
});

it('has no weight before there is a digit', () => {
  expect(parseWeight('')).toBeNull();
  expect(parseWeight('.')).toBeNull();
  expect(parseWeight('72.')).toBe(72);
});

it('keeps the ruler still while a weight is half typed', () => {
  expect(toWeightLine(7, true)).toBeNull();
  expect(toWeightLine(7, false)).toBe(60);
  expect(toWeightLine(72.5, true)).toBe(145);
  expect(toWeightLine(250, true)).toBe(400);
});

it('starts the target on the side of the goal, inside the ruler', () => {
  expect(getFirstTarget('loseFat', 72.5)).toBe(67.5);
  expect(getFirstTarget('buildMuscle', 198)).toBe(200);
});

it('plans full weeks', () => {
  const plan = planWeight(
    { weightKg: 72.5, targetWeightKg: 67, weeklyPaceKg: 0.5 },
    new Date(2026, 11, 26),
  );
  expect(plan).toEqual({ changeKg: -5.5, weeks: 11, date: new Date(2027, 2, 13) });
});
