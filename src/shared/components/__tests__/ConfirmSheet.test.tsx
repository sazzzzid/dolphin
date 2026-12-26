import { useState } from 'react';

import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfirmSheet } from '../overlay/ConfirmSheet';
import { Button } from '../ui';

const METRICS = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const onConfirm = jest.fn();

function Page({ isConfirming = false, error = null as string | null }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <Button title="Delete" onPress={() => setIsOpen(true)} />
      <ConfirmSheet
        isOpen={isOpen}
        title="Delete this?"
        description="It can’t be undone."
        confirmTitle="Yes"
        cancelTitle="No"
        isConfirming={isConfirming}
        error={error}
        onConfirm={onConfirm}
        onClose={() => setIsOpen(false)}
      />
    </SafeAreaProvider>
  );
}
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => onConfirm.mockClear());

it('is closed at first, and can be opened again and again', async () => {
  await render(<Page />);
  for (let time = 0; time < 2; time += 1) {
    expect(screen.queryByText('Delete this?')).toBeNull();
    await press('Delete');
    expect(screen.getByRole('header', { name: 'Delete this?' })).toBeOnTheScreen();
    await press('No');
  }
  expect(onConfirm).not.toHaveBeenCalled();
});

it('confirms once it is asked to', async () => {
  await render(<Page />);
  await press('Delete');
  await press('Yes');
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

it('blocks both buttons while it works', async () => {
  await render(<Page isConfirming />);
  await press('Delete');
  expect(screen.getByRole('button', { name: 'Yes' })).toBeBusy();
  expect(screen.getByRole('button', { name: 'No' })).toBeDisabled();
});

it('says why the last try failed', async () => {
  await render(<Page error="Please try again." />);
  await press('Delete');
  expect(screen.getByRole('alert')).toHaveTextContent('Please try again.');
});
