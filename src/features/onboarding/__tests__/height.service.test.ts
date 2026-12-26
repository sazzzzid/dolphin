import { toRulerValue, toShownHeight } from '../services/height.service';

it.each([
  [172, 'cm', 172],
  [172, 'ft', 68],
  [220, 'ft', 86],
  [120, 'ft', 48],
  [95, 'cm', 95],
  [null, 'cm', null],
] as const)('shows %s cm in %s as %s', (heightCm, unit, amount) => {
  expect(toShownHeight(heightCm, unit)).toBe(amount);
});

describe('the ruler', () => {
  it.each([0, 1, 2, 12, 17, 21, 22])('waits for another digit after %d', (amount) => {
    expect(toRulerValue(amount, 'cm', true)).toBeNull();
  });

  it.each([
    [172, 172],
    [3, 120],
    [11, 120],
    [23, 120],
    [95, 120],
    [119, 120],
    [221, 220],
    [999, 220],
  ])('goes for %d to %d', (amount, value) => {
    expect(toRulerValue(amount, 'cm', true)).toBe(value);
  });

  it('goes to the nearest end once the typing is done', () => {
    expect(toRulerValue(18, 'cm', false)).toBe(120);
    expect(toRulerValue(null, 'cm', false)).toBeNull();
  });

  it('has nothing to wait for in feet', () => {
    expect(toRulerValue(3 * 12 + 8, 'ft', true)).toBe(48);
    expect(toRulerValue(9 * 12, 'ft', true)).toBe(86);
  });
});
