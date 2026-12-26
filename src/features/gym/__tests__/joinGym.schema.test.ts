import { joinGymFormSchema } from '../schemas/joinGym.schema';

const accepts = (gymCode: string, memberCode: string) =>
  joinGymFormSchema.safeParse({ gymCode, memberCode }).success;

it.each(['0427', ' 0427 ', '9999'])('accepts the gym code "%s"', (gymCode) => {
  expect(accepts(gymCode, 'MEM-0163')).toBe(true);
});

it.each(['', '427', '04270', '0000', 'MEM-0427'])('refuses the gym code "%s"', (gymCode) => {
  expect(accepts(gymCode, 'MEM-0163')).toBe(false);
});

it.each(['MEM-0163', ' mem-0163 ', 'MEM 0163', 'MEM0163', '0163'])(
  'accepts the member code "%s"',
  (memberCode) => {
    expect(accepts('0427', memberCode)).toBe(true);
  },
);

it.each(['', 'MEM-', 'MEM-163', 'MEM-01630', 'MEM-0000', 'GYM-0163'])(
  'refuses the member code "%s"',
  (memberCode) => {
    expect(accepts('0427', memberCode)).toBe(false);
  },
);
