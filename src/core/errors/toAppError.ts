import { z, ZodError } from 'zod';

import { AppError, type AppErrorCode } from './AppError';

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
    requestId: z.string().optional(),
  }),
});

const CODE_BY_STATUS: Partial<Record<number, AppErrorCode>> = {
  400: 'VALIDATION',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION',
  426: 'UPGRADE_REQUIRED',
  429: 'RATE_LIMITED',
};

const FIRST_SERVER_ERROR_STATUS = 500;

function codeForStatus(status: number): AppErrorCode {
  return CODE_BY_STATUS[status] ?? (status >= FIRST_SERVER_ERROR_STATUS ? 'SERVER' : 'UNKNOWN');
}

/** The header can also hold a date. Our backend always sends seconds, so anything else is ignored. */
function parseRetryAfter(header: string | null | undefined): number | undefined {
  const seconds = Number(header);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined;
}

/** For a reply with an error status. `body` is the parsed JSON, if there was any. */
export function appErrorFromResponse(
  status: number,
  body: unknown,
  retryAfter?: string | null,
): AppError {
  const envelope = errorEnvelopeSchema.safeParse(body).data?.error;
  return new AppError(codeForStatus(status), `HTTP ${status} ${envelope?.code ?? ''}`.trim(), {
    status,
    serverCode: envelope?.code,
    fieldErrors: envelope?.fields,
    requestId: envelope?.requestId,
    retryAfterSec: parseRetryAfter(retryAfter),
  });
}

/** Turns anything thrown into an AppError. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof ZodError) {
    const paths = error.issues.map((issue) => issue.path.join('.') || '(root)').join(', ');
    return new AppError('CONTRACT', `Unexpected response shape at: ${paths}`);
  }
  return new AppError('UNKNOWN', 'Unexpected error', { cause: error });
}
