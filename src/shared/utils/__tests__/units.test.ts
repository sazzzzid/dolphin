import { fromWholeHeight, toWholeHeight } from '../format/units';

it('keeps what was picked in inches', () => {
  for (let inches = 48; inches <= 86; inches += 1) {
    expect(toWholeHeight(fromWholeHeight(inches, 'ft'), 'ft')).toBe(inches);
  }
});
