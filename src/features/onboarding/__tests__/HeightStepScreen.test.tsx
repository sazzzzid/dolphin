import { ScrollView, TextInput } from 'react-native';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HeightStepScreen } from '../screens/HeightStepScreen';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn(), dismissTo: jest.fn() } }));

// Jest's stand-in for the text field doesn't have it.
const mockSetSelection = jest.fn();
Object.assign(TextInput.prototype, { setSelection: mockSetSelection });

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const ERROR = /^Enter a height from 120 to 220 cm/;

const ruler = () => screen.getByLabelText('Height');
const cm = () => screen.getByLabelText('Height in centimetres');
const press = (name: string, role: 'button' | 'radio' = 'button') =>
  fireEvent.press(screen.getByRole(role, { name }));
/** Moves the ruler the way a screen reader does. */
const step = (actionName: 'increment' | 'decrement') =>
  fireEvent(ruler(), 'accessibilityAction', { nativeEvent: { actionName } });

beforeEach(async () => {
  jest.mocked(router.navigate).mockClear();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <HeightStepScreen />
    </SafeAreaProvider>,
  );
});

it('starts on the height of the design and continues with it', async () => {
  expect(cm().props.value).toBe('172');
  expect(ruler()).toHaveAccessibilityValue({ text: '172 cm' });

  await press('Continue');
  expect(router.navigate).toHaveBeenCalledTimes(1);
});

it('keeps the number and the ruler in step', async () => {
  await step('increment');
  expect(cm().props.value).toBe('173');

  await fireEvent.changeText(cm(), '165');
  expect(ruler()).toHaveAccessibilityValue({ text: '165 cm' });
});

it('follows a finger on the ruler, where taller is higher up', async () => {
  const LINE_HEIGHT = 10;
  const at = (heightCm: number) => ({
    nativeEvent: { contentOffset: { x: 0, y: (220 - heightCm) * LINE_HEIGHT } },
  });
  const line = within(ruler()).getByText('180', { includeHiddenElements: true });

  await fireEvent(line, 'scrollBeginDrag', at(172));
  await fireEvent(line, 'momentumScrollEnd', at(190));
  expect(cm().props.value).toBe('190');
});

it('says what is wrong after typing, not during it, and stops as soon as it is right', async () => {
  await fireEvent(cm(), 'focus');
  await fireEvent.changeText(cm(), '95');
  expect(screen.queryByText(ERROR)).toBeNull();

  await fireEvent(cm(), 'blur');
  expect(await screen.findByText(ERROR)).toBeOnTheScreen();

  await fireEvent.changeText(cm(), '180');
  expect(screen.queryByText(ERROR)).toBeNull();
  await fireEvent.changeText(cm(), '18');
  expect(screen.queryByText(ERROR)).toBeNull();
});

it('selects the number once per tap, and not while typing', async () => {
  mockSetSelection.mockClear();
  await fireEvent(cm(), 'focus');
  expect(mockSetSelection).toHaveBeenCalledWith(0, 3);

  await fireEvent.changeText(cm(), '1');
  await fireEvent.changeText(cm(), '18');
  expect(mockSetSelection).toHaveBeenCalledTimes(1);
  expect(cm().props.selectTextOnFocus).toBeUndefined();
});

it('starts a new number with the first key, also when the field was active already', async () => {
  await fireEvent(cm(), 'focus');
  await fireEvent.changeText(cm(), '185');
  await fireEvent(cm(), 'press');
  await fireEvent.changeText(cm(), '1851');
  expect(cm().props.value).toBe('1');
});

describe('the ruler follows what is typed', () => {
  const LINE_HEIGHT = 10;
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo');
  const lineOf = (heightCm: number) => (220 - heightCm) * LINE_HEIGHT;
  const typing = async (text: string) => {
    await fireEvent(cm(), 'focus');
    await fireEvent.changeText(cm(), text);
  };
  beforeEach(() => scrollTo.mockClear());

  it.each([
    ['185', 185],
    ['95', 120],
    ['250', 220],
  ])('goes for %s to %d', async (text, heightCm) => {
    await typing(text);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: lineOf(heightCm) }));
  });

  it('waits while the number is half typed, and gives up when the field is left', async () => {
    await typing('18');
    expect(scrollTo).not.toHaveBeenCalled();

    await fireEvent(cm(), 'blur');
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: lineOf(120) }));
  });

  it('is not overruled by a glide that was still going', async () => {
    const line = within(ruler()).getByText('180', { includeHiddenElements: true });
    const at = (heightCm: number) => ({
      nativeEvent: { contentOffset: { x: 0, y: lineOf(heightCm) } },
    });
    await fireEvent(line, 'scrollBeginDrag', at(172));
    await typing('145');
    await fireEvent(line, 'momentumScrollEnd', at(200));

    expect(cm().props.value).toBe('145');
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ y: lineOf(145) }));
  });
});

it.each(['', '95', '221'])('refuses "%s"', async (text) => {
  await fireEvent.changeText(cm(), text);
  await press('Continue');

  expect(await screen.findByText(ERROR)).toBeOnTheScreen();
  expect(router.navigate).not.toHaveBeenCalled();

  await fireEvent.changeText(cm(), '180');
  expect(screen.queryByText(ERROR)).toBeNull();
});

it.each(['120', '220'])('accepts %s, the end of the range', async (text) => {
  await fireEvent.changeText(cm(), text);
  await press('Continue');
  expect(router.navigate).toHaveBeenCalledTimes(1);
});

it('ignores anything that is not a digit', async () => {
  await fireEvent.changeText(cm(), '1.8');
  expect(cm().props.value).toBe('18');
});

describe('in feet', () => {
  const feet = () => screen.getByLabelText('Feet');
  const inches = () => screen.getByLabelText('Inches');
  beforeEach(() => press('Feet and inches', 'radio'));

  it('shows the same height, and does not change it', async () => {
    expect(feet().props.value).toBe('5');
    expect(inches().props.value).toBe('8');
    expect(ruler()).toHaveAccessibilityValue({ text: '5 ft 8 in' });

    await press('Centimetres', 'radio');
    expect(cm().props.value).toBe('172');
  });

  it('takes feet and inches, and shows them in centimetres', async () => {
    await fireEvent.changeText(feet(), '6');
    await fireEvent.changeText(inches(), '1');
    expect(ruler()).toHaveAccessibilityValue({ text: '6 ft 1 in' });

    await press('Centimetres', 'radio');
    expect(cm().props.value).toBe('185');
  });

  it('shows the same height on the ruler and in the number at the very end', async () => {
    await press('Centimetres', 'radio');
    await fireEvent.changeText(cm(), '220');
    await press('Feet and inches', 'radio');
    expect([feet().props.value, inches().props.value]).toEqual(['7', '2']);
    expect(ruler()).toHaveAccessibilityValue({ text: '7 ft 2 in' });
  });

  it('goes on to the inches after the feet', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockClear();
    await fireEvent.changeText(feet(), '6');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('also goes on when the same feet are typed again', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockClear();
    await fireEvent(feet(), 'keyPress', { nativeEvent: { key: '5' } });
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('does not lose the second of two equal digits', async () => {
    await fireEvent.changeText(inches(), '1');
    const { onKeyPress } = inches().props;
    await fireEvent.changeText(inches(), '11');
    // Android reports the key late, and then it still belongs to the field as it was.
    await act(async () => onKeyPress({ nativeEvent: { key: '1' } }));
    expect(inches().props.value).toBe('11');
  });

  it('has no 12 inches', async () => {
    await fireEvent.changeText(inches(), '12');
    expect(inches().props.value).toBe('8');
  });
});

it('goes back to the sex step', async () => {
  await press('Back');
  expect(router.dismissTo).toHaveBeenCalledWith('/profile-setup/sex');
});
