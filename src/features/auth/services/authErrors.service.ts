import type { AppError } from '@/core/errors';

import { AUTH_ERRORS, type AuthErrorKey } from '../constants';

type FormErrorPlace = 'email' | 'password' | 'root';
/** `offline` gets its own icon, and a "Try again" button. */
type FormErrorType = 'server' | 'offline';
export type AuthFormError<Place extends FormErrorPlace = FormErrorPlace> = {
  place: Place;
  type: FormErrorType;
  message: AuthErrorKey;
};

export type ClosedAccountKind = 'suspended' | 'deleted';

/** What went wrong with a verification link, which decides what the user can do next. */
export type VerifyFailure = 'deadLink' | ClosedAccountKind | 'retry';
/** What went wrong with saving a new password. */
export type ResetFailure = 'deadLink' | 'maybeSaved' | 'deleted' | 'invalidPassword' | 'retry';
/** The password was right, but this account can't sign in yet, or any more. */
export type LoginBlock = 'unverified' | ClosedAccountKind;

export function isEmailTaken({ options }: AppError): boolean {
  return options.serverCode === 'EMAIL_ALREADY_EXISTS';
}

function toGeneralMessage({ code }: AppError, rateLimitedMessage: AuthErrorKey): AuthErrorKey {
  if (code === 'RATE_LIMITED') return rateLimitedMessage;
  if (code === 'NETWORK') return AUTH_ERRORS.offline;
  if (code === 'SERVER' || code === 'TIMEOUT') return AUTH_ERRORS.server;
  return AUTH_ERRORS.unknown;
}

/** For a message above a form, when no single field is to blame. */
export function toFormError(
  error: AppError,
  rateLimitedMessage: AuthErrorKey,
): AuthFormError<'root'> {
  return error.code === 'NETWORK'
    ? { place: 'root', type: 'offline', message: AUTH_ERRORS.offlineForm }
    : { place: 'root', type: 'server', message: toGeneralMessage(error, rateLimitedMessage) };
}

/** Decides what to say, and under which field, when the backend refuses to create the account. */
export function toRegisterFormErrors(error: AppError): AuthFormError[] {
  if (isEmailTaken(error)) {
    return [{ place: 'email', type: 'server', message: AUTH_ERRORS.emailTaken }];
  }

  const { fieldErrors } = error.options;
  const errors: AuthFormError[] = [];
  if (fieldErrors?.email) {
    errors.push({ place: 'email', type: 'server', message: AUTH_ERRORS.emailInvalid });
  }
  if (fieldErrors?.password) {
    errors.push({ place: 'password', type: 'server', message: AUTH_ERRORS.passwordLength });
  }
  return errors.length > 0 ? errors : [toFormError(error, AUTH_ERRORS.rateLimited)];
}

/** For the form that asks for an email. The "Send a new link" button has its own message below. */
export function toEmailFormError(error: AppError): AuthFormError<'email' | 'root'> {
  return error.options.fieldErrors?.email
    ? { place: 'email', type: 'server', message: AUTH_ERRORS.emailInvalid }
    : toFormError(error, AUTH_ERRORS.rateLimited);
}

export type ResendProblem = { variant: 'error' | 'offline'; message: AuthErrorKey };

export function toResendProblem(error: AppError): ResendProblem {
  return {
    variant: error.code === 'NETWORK' ? 'offline' : 'error',
    message: error.options.fieldErrors?.email
      ? AUTH_ERRORS.emailInvalid
      : toGeneralMessage(error, AUTH_ERRORS.tooManyLinks),
  };
}

function toClosedAccount(serverCode: string | undefined): ClosedAccountKind | null {
  if (serverCode === 'ACCOUNT_SUSPENDED') return 'suspended';
  if (serverCode === 'ACCOUNT_DELETED') return 'deleted';
  return null;
}

export function toVerifyMessage(error: AppError): AuthErrorKey {
  return toGeneralMessage(error, AUTH_ERRORS.rateLimited);
}

const DEAD_LINK_CODES: ReadonlySet<string> = new Set([
  'INVALID_TOKEN',
  'TOKEN_EXPIRED',
  'TOKEN_ALREADY_USED',
]);

/** Other refused requests say nothing about the link, so the user can try it again. */
function isLinkDead({ options }: AppError): boolean {
  return DEAD_LINK_CODES.has(options.serverCode ?? '') || Boolean(options.fieldErrors?.token);
}

/**
 * A link is dead when it is unknown, expired, or cancelled by a newer one. Opening the link of an
 * account that is already verified succeeds, so trying again after a lost reply is safe.
 */
export function toVerifyFailure(error: AppError): VerifyFailure {
  const closedAccount = toClosedAccount(error.options.serverCode);
  if (closedAccount) return closedAccount;
  return isLinkDead(error) ? 'deadLink' : 'retry';
}

/** The reply got lost, so the backend may have saved the password anyway. */
export function isReplyLost({ code }: AppError): boolean {
  return code === 'NETWORK' || code === 'TIMEOUT';
}

/**
 * Unlike a verification link, a used reset link always fails. So after a lost reply, "already used"
 * most likely means that the first try worked.
 */
export function toResetFailure(error: AppError, wasReplyLost: boolean): ResetFailure {
  const { serverCode, fieldErrors } = error.options;
  if (serverCode === 'ACCOUNT_DELETED') return 'deleted';
  if (serverCode === 'TOKEN_ALREADY_USED' && wasReplyLost) return 'maybeSaved';
  if (fieldErrors?.newPassword) return 'invalidPassword';
  return isLinkDead(error) ? 'deadLink' : 'retry';
}

export function toLoginBlock({ options }: AppError): LoginBlock | null {
  return options.serverCode === 'EMAIL_NOT_VERIFIED'
    ? 'unverified'
    : toClosedAccount(options.serverCode);
}

/**
 * The backend checked the login and refused it. It also refuses a password shorter than 12
 * characters, without checking it.
 */
export function isWrongLogin({ options }: AppError): boolean {
  const { serverCode, fieldErrors } = options;
  return (
    serverCode === 'INVALID_CREDENTIALS' || Boolean(fieldErrors?.email ?? fieldErrors?.password)
  );
}
