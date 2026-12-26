/** Forgets passwords, tokens and emails as soon as the screen closes. Query keeps them 5 minutes otherwise. */
export const SENSITIVE_MUTATION_GC_MS = 0;

export const APP_VERSION_MAX_LENGTH = 32;

/**
 * How long the logo with the loader stays at least. When nobody is signed in there is nothing to
 * wait for, and without this the loader would never be seen. Every start takes at least this long.
 */
export const MIN_OPENING_MS = 800;

/** Wait between two "Send a new link" taps, because each new link cancels the one before it. */
export const RESEND_COOLDOWN_SEC = 30;
/** The backend allows 3 links per 15 minutes. Used only if its reply has no `Retry-After`. */
export const RESEND_BLOCKED_SEC = 15 * 60;

/** Translation keys. Form errors are translated where they are shown. */
export const AUTH_ERRORS = {
  emailInvalid: 'auth:error.emailInvalid',
  emailTaken: 'auth:error.emailTaken',
  passwordMissing: 'auth:error.passwordMissing',
  passwordLength: 'auth:error.passwordLength',
  passwordTooShort: 'auth:error.passwordTooShort',
  passwordTooLong: 'auth:error.passwordTooLong',
  invalidLogin: 'auth:error.invalidLogin',
  sessionExpired: 'auth:error.sessionExpired',
  sessionRevoked: 'auth:error.sessionRevoked',
  lockedOut: 'auth:error.lockedOut',
  tooManyLinks: 'auth:error.tooManyLinks',
  noEmailApp: 'auth:error.noEmailApp',
  noSupportEmailApp: 'auth:error.noSupportEmailApp',
  offlineForm: 'auth:error.offlineForm',
  rateLimited: 'errors:rateLimited',
  offline: 'errors:offline',
  server: 'errors:server',
  unknown: 'errors:unknown',
} as const;

export type AuthErrorKey = (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS];
