import { joinCodesSchema } from '../schemas/joinGym.schema';

const check = (gymCode: string, memberCode: string) =>
  joinCodesSchema.safeParse({ gymCode, memberCode }).error?.issues.map(({ message }) => message) ??
  [];

it.each([
  ['0427', '0163'],
  // The backend decides which codes exist.
  ['0000', '0000'],
])('accepts %s and %s', (gymCode, memberCode) => {
  expect(check(gymCode, memberCode)).toEqual([]);
});

it('says for each code what is missing', () => {
  expect(check('', '')).toEqual(['Enter your gym code.', 'Enter your MEM code.']);
  expect(check('042', '01')).toEqual([
    'Enter all 4 digits of the gym code.',
    'Enter all 4 digits after MEM-.',
  ]);
});
