import { StyleSheet, Text } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { Fold } from '../layout/Fold';

const measure = (height: number) =>
  fireEvent(screen.getByText('Message'), 'layout', { nativeEvent: { layout: { height } } });
const heightOfFold = () => StyleSheet.flatten(screen.root?.props.style).height;

beforeEach(async () => {
  await render(
    <Fold isOpen>
      <Text>Message</Text>
    </Fold>,
  );
});

it('settles when pixel rounding gives a slightly different height each time', async () => {
  // Real values from a phone. Following each of them made the page measure itself forever.
  await measure(32);
  const settled = heightOfFold();
  for (const height of [32.380950927734375, 32, 32.380950927734375]) {
    await measure(height);
    expect(heightOfFold()).toBe(settled);
  }
});

it('still grows with its content', async () => {
  await measure(32);
  await measure(52.4);
  expect(heightOfFold()).toBe(53);
});
