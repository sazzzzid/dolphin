import { renderHook } from '@testing-library/react-native';

import { useErrorText } from '@/shared/hooks';

it('translates the key of a form error, and never shows any other message', async () => {
  const { result } = await renderHook(() => useErrorText());
  const toErrorText = result.current;

  expect(toErrorText(undefined)).toBeUndefined();
  expect(toErrorText('auth:error.passwordMissing')).toBe('Enter your password.');
  expect(toErrorText('onboarding:error.tooYoung', { years: 18 })).toBe(
    'You need to be at least 18 years old.',
  );
  expect(toErrorText('Invalid input: expected string')).toBe(
    'Something went wrong. Please try again.',
  );
});
