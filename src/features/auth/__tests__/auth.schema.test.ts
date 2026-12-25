import { registerFormSchema } from '../schemas/auth.schema';

const parseEmail = (email: string) =>
  registerFormSchema.safeParse({ email, password: 'twelve chars!' });

it.each([
  [' Maya@Example.com ', 'maya@example.com'],
  ['o’brien'.replace('’', "'") + '@example.com', "o'brien@example.com"],
  ['a&b+gym@example.com', 'a&b+gym@example.com'],
  ['maya@münchen.de', 'maya@münchen.de'],
  ['maya@xn--e1aybc.xn--p1ai', 'maya@xn--e1aybc.xn--p1ai'],
])('accepts %s, like the backend', (typed, email) => {
  expect(parseEmail(typed).data?.email).toBe(email);
});

it.each([
  '',
  'maya',
  'maya@example',
  'maya@example.',
  '@example.com',
  'a@b@example.com',
  'a b@example.com',
])('refuses "%s"', (typed) => {
  expect(parseEmail(typed).success).toBe(false);
});
