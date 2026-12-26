import { AccessibilityInfo } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { BannerSlot } from '../feedback/BannerSlot';
import { FormError } from '../form/FormError';

const HIDDEN = { includeHiddenElements: true };
const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');

beforeEach(() => announce.mockClear());

it('keeps an error on screen while it folds away, but not for screen readers', async () => {
  const { rerender } = await render(<FormError message="Enter your name." />);
  expect(screen.getByRole('alert')).toHaveTextContent('Enter your name.');

  await rerender(<FormError message={undefined} />);
  expect(screen.queryByText('Enter your name.')).toBeNull();
  expect(screen.getByText('Enter your name.', HIDDEN)).toBeTruthy();
});

it('reads an error out each time it comes back, and once while it stays', async () => {
  const { rerender } = await render(<FormError message="Enter your name." />);
  await rerender(<FormError message="Enter your name." />);
  expect(announce).toHaveBeenCalledTimes(1);

  await rerender(<FormError message={undefined} />);
  await rerender(<FormError message="Enter your name." />);
  expect(announce).toHaveBeenCalledTimes(2);
});

it('shows one banner at a time in its place', async () => {
  const { rerender } = await render(<BannerSlot banner={{ variant: 'info', message: 'First' }} />);
  await rerender(<BannerSlot banner={{ variant: 'error', message: 'Second' }} />);

  expect(screen.queryByText('First', HIDDEN)).toBeNull();
  expect(screen.getByRole('alert')).toHaveTextContent('Second');
});
