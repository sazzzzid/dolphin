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

export const AUTH_ERRORS = {
  emailInvalid: 'Enter a full email, like maya@example.com.',
  emailTaken: 'This email already has an account. Sign in or reset your password.',
  passwordMissing: 'Enter your password.',
  passwordLength: 'Password must be 12 to 128 characters.',
  passwordTooShort: 'Use at least 12 characters.',
  passwordTooLong: 'Use at most 128 characters.',
  invalidLogin: 'Email or password is incorrect. Try again, or reset your password.',
  sessionExpired: 'Your session has expired. Please sign in again.',
  sessionRevoked: 'You’ve been signed out. Please sign in again.',
  rateLimited: 'Too many attempts. Try again later.',
  lockedOut: 'Too many attempts. You can try again when the timer ends.',
  tooManyLinks: 'You’ve asked for several links. Check your spam folder, or try again later.',
  noEmailApp: 'We couldn’t open your email app. Open it yourself to find the link.',
  noSupportEmailApp: 'We couldn’t open your email app. Write to us at',
  offline: 'You’re offline. Check your connection and try again.',
  offlineForm: 'You’re offline. What you typed is still here. Try again when you’re connected.',
  server: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
} as const;
