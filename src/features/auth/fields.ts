import type { TextInputProps } from 'react-native';

/** What autofill, password managers and the keyboard need to know about each field. */
const PLAIN_TEXT = {
  autoCapitalize: 'none',
  autoCorrect: false,
} as const satisfies TextInputProps;

export const EMAIL_FIELD = {
  ...PLAIN_TEXT,
  label: 'Email',
  keyboardType: 'email-address',
  autoComplete: 'email',
  textContentType: 'emailAddress',
} as const satisfies TextInputProps & { label: string };

/** For a field with another one below it. The keyboard stays open while the focus moves. */
export const NEXT_FIELD = {
  returnKeyType: 'next',
  submitBehavior: 'submit',
} as const satisfies TextInputProps;

export const CURRENT_PASSWORD_FIELD = {
  ...PLAIN_TEXT,
  label: 'Password',
  secureTextEntry: true,
  autoComplete: 'current-password',
  textContentType: 'password',
  returnKeyType: 'done',
} as const satisfies TextInputProps & { label: string };

export const NEW_PASSWORD_FIELD = {
  ...CURRENT_PASSWORD_FIELD,
  autoComplete: 'new-password',
  textContentType: 'newPassword',
} as const satisfies TextInputProps & { label: string };
