import { formatHeight, fromWholeHeight, toWholeHeight } from '../format/units';

it.each([
  [172, 'cm', '172 cm'],
  [172, 'ft', '5 ft 8 in'],
  [182.88, 'ft', '6 ft 0 in'],
  [121.92, 'ft', '4 ft 0 in'],
] as const)('writes %d cm in %s as "%s"', (heightCm, unit, text) => {
  expect(formatHeight(toWholeHeight(heightCm, unit), unit)).toBe(text);
});

it('keeps what was picked in inches', () => {
  for (let inches = 48; inches <= 86; inches += 1) {
    expect(toWholeHeight(fromWholeHeight(inches, 'ft'), 'ft')).toBe(inches);
  }
});
