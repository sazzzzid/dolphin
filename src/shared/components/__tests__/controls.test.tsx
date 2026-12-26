import { fireEvent, render, screen } from '@testing-library/react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useForm } from 'react-hook-form';

import { FormInput } from '../form/FormInput';
import { Button, IconButton, ProgressBar } from '../ui';

function PasswordField() {
  const { control } = useForm({ defaultValues: { password: '' } });
  return <FormInput control={control} name="password" label="Password" secureTextEntry />;
}

describe('Button', () => {
  it.each([{}, { variant: 'secondary' }, { variant: 'ghost' }, { variant: 'link' }] as const)(
    'can be pressed: %o',
    async (props) => {
      const onPress = jest.fn();
      await render(<Button title="Save" onPress={onPress} {...props} />);
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [{ isLoading: true }, { busy: true, disabled: true }],
    [{ disabled: true }, { busy: false, disabled: true }],
  ])('blocks presses with %o', async (props, state) => {
    const onPress = jest.fn();
    await render(<Button title="Save" onPress={onPress} {...props} />);
    const button = screen.getByRole('button', { name: 'Save' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toEqual(state);
  });
});

it('gives an icon button its name', async () => {
  const onPress = jest.fn();
  await render(<IconButton icon={ArrowLeft} accessibilityLabel="Back" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('tells screen readers how far the progress bar is', async () => {
  await render(<ProgressBar value={3} max={13} accessibilityLabel="Profile setup" />);
  expect(screen.getByRole('progressbar', { name: 'Profile setup' })).toHaveAccessibilityValue({
    min: 0,
    max: 13,
    now: 3,
  });
});

it('shows and hides a password', async () => {
  await render(<PasswordField />);
  const field = () => screen.getByLabelText('Password');
  expect(field().props.secureTextEntry).toBe(true);

  await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
  expect(field().props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
  expect(field().props.secureTextEntry).toBe(true);
});
