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
  expect(check('', '')).toEqual(['gym:codeError.gymMissing', 'gym:codeError.memberMissing']);
  expect(check('042', '01')).toEqual(['gym:codeError.gymShort', 'gym:codeError.memberShort']);
});
