import { appErrorFromResponse, AppError } from '@/core/errors';

import { AUTH_ERRORS } from '../constants';
import {
  isWrongLogin,
  toRegisterFormErrors,
  toResendProblem,
  toVerifyFailure,
} from '../services/authErrors.service';
import { formatCountdown } from '../services/countdown.service';

const refused = (status: number, code: string, fields?: Record<string, string>) =>
  appErrorFromResponse(status, { success: false, error: { code, message: 'raw', fields } });

it.each([
  [refused(400, 'INVALID_TOKEN'), 'deadLink'],
  [refused(400, 'TOKEN_EXPIRED'), 'deadLink'],
  [refused(400, 'TOKEN_ALREADY_USED'), 'deadLink'],
  [refused(422, 'VALIDATION_ERROR', { token: 'too long' }), 'deadLink'],
  [refused(403, 'ACCOUNT_SUSPENDED'), 'suspended'],
  [refused(403, 'ACCOUNT_DELETED'), 'deleted'],
  [refused(429, 'RATE_LIMIT_EXCEEDED'), 'retry'],
  [refused(500, 'INTERNAL_SERVER_ERROR'), 'retry'],
  [new AppError('NETWORK', 'x'), 'retry'],
  [new AppError('TIMEOUT', 'x'), 'retry'],
])('verify: %s is %s', (error, failure) => {
  expect(toVerifyFailure(error)).toBe(failure);
});

it.each([
  [refused(429, 'RATE_LIMIT_EXCEEDED'), AUTH_ERRORS.tooManyLinks],
  [refused(422, 'VALIDATION_ERROR', { email: 'raw' }), AUTH_ERRORS.emailInvalid],
  [new AppError('NETWORK', 'x'), AUTH_ERRORS.offline],
  [new AppError('TIMEOUT', 'x'), AUTH_ERRORS.server],
  [new AppError('CONTRACT', 'x'), AUTH_ERRORS.unknown],
  [refused(500, 'INTERNAL_SERVER_ERROR'), AUTH_ERRORS.server],
])('resend: %s has its own message', (error, message) => {
  expect(toResendProblem(error)).toEqual({
    variant: error.code === 'NETWORK' ? 'offline' : 'error',
    message,
  });
});

it('login: blames the login only when the backend refused what was typed', () => {
  expect(isWrongLogin(refused(401, 'INVALID_CREDENTIALS'))).toBe(true);
  expect(isWrongLogin(refused(422, 'VALIDATION_ERROR', { password: 'raw' }))).toBe(true);
  expect(isWrongLogin(refused(422, 'VALIDATION_ERROR', { 'device.appVersion': 'raw' }))).toBe(
    false,
  );
});

it('register: puts every refused field under its own input', () => {
  const error = refused(422, 'VALIDATION_ERROR', { email: 'raw', password: 'raw' });
  expect(toRegisterFormErrors(error)).toEqual([
    { place: 'email', type: 'server', message: AUTH_ERRORS.emailInvalid },
    { place: 'password', type: 'server', message: AUTH_ERRORS.passwordLength },
  ]);
});

it.each([
  [30, '0:30'],
  [9, '0:09'],
  [90, '1:30'],
])('shows %i seconds as %s', (seconds, text) => {
  expect(formatCountdown(seconds)).toBe(text);
});
