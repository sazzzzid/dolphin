export type AppErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'UPGRADE_REQUIRED'
  | 'SERVER'
  | 'CONTRACT'
  | 'UNKNOWN';

type AppErrorOptions = {
  status?: number;
  /** `error.code` from the backend, e.g. "EMAIL_NOT_VERIFIED". */
  serverCode?: string;
  /** Keyed by field name. The text is the backend's, so never show it to users. */
  fieldErrors?: Record<string, string>;
  requestId?: string;
  /** How long to wait before trying again, from the `Retry-After` header. */
  retryAfterSec?: number;
  cause?: unknown;
};

export class AppError extends Error {
  /** `message` is technical, for logs only. */
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly options: AppErrorOptions = {},
  ) {
    super(message, { cause: options.cause });
    this.name = 'AppError';
  }
}
