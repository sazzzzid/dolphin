import { toTypedDigits } from '../services/typing.service';

const type = (before: string, after: string, isFirstKey = false, maxLength = 3) =>
  toTypedDigits({ before, after, maxLength, isFirstKey });

it('keeps what fits', () => {
  expect(type('17', '172')).toBe('172');
  expect(type('172', '17')).toBe('17');
  expect(type('1', '')).toBe('');
});

it('drops anything but digits, and zeros in front', () => {
  expect(type('', '1.8')).toBe('18');
  expect(type('0', '01')).toBe('1');
  expect(type('0', '0185')).toBe('185');
  expect(type('', '0')).toBe('0');
});

it.each([
  ['at the end', '1725'],
  ['in the middle', '1752'],
  ['in front', '5172'],
])('starts over when a full number gets its first key %s', (_, after) => {
  expect(type('172', after, true)).toBe('5');
});

it('ignores a digit too many while typing', () => {
  expect(type('172', '1725')).toBe('172');
});

it('takes the newest digit when there is room for one', () => {
  expect(type('5', '56', false, 1)).toBe('6');
  expect(type('5', '65', false, 1)).toBe('6');
  expect(type('5', '55', false, 1)).toBe('5');
});
