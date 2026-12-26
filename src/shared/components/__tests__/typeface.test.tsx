import { render, screen } from '@testing-library/react-native';

import { TypefaceContext, typeScale } from '@/shared/theme';

import { Button, Text } from '../ui';

const classOf = (text: string): string => String(screen.getByText(text).props.className);

it('keeps the font of the phone where nothing else is chosen, such as sign in', async () => {
  await render(<Text variant="h1">Welcome back</Text>);
  expect(classOf('Welcome back')).toContain('text-h1');
  expect(classOf('Welcome back')).not.toMatch(/font-(heading|body)/);
});

it('uses one font for headlines and one for the rest', async () => {
  await render(
    <TypefaceContext value="brand">
      <Text variant="h1">Join your gym</Text>
      <Text>Ask your gym</Text>
    </TypefaceContext>,
  );
  expect(classOf('Join your gym')).toContain('font-heading');
  expect(classOf('Join your gym')).toContain('font-bold');
  // One size and one font only, or the result would depend on the order in the style sheet.
  expect(classOf('Join your gym')).not.toMatch(/font-body|text-h1/);
  expect(classOf('Ask your gym')).toContain('font-body');
});

it.each([
  ['system', false],
  ['brand', true],
] as const)('makes the main button taller only with the %s font: %s', async (typeface, isTall) => {
  await render(
    <TypefaceContext value={typeface}>
      <Button title="Continue" />
    </TypefaceContext>,
  );
  const box = String(screen.getByRole('button', { name: 'Continue' }).props.className);
  expect(box.includes('min-h-14')).toBe(isTall);
});

it.each(['heading-xl', 'heading-lg', 'heading-md', 'heading-sm'] as const)(
  'leaves room under the line for a "g" in %s',
  (name) => {
    const { size, lineHeight } = typeScale[name];
    expect(lineHeight / size).toBeGreaterThanOrEqual(1.2);
  },
);
