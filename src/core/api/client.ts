import type { z } from 'zod';

import { endSession, refreshAccessToken } from '../auth/refresh';
import { getFreshAccessToken } from '../auth/tokens';
import { toAppError } from '../errors';

import { type ApiPath, type HttpMethod, type HttpRequest, sendRequest } from './http';

/** The backend sends SESSION_EXPIRED for an expired access token too, so these mean "refresh". */
const REFRESHABLE_CODES: ReadonlySet<string> = new Set(['SESSION_EXPIRED', 'INVALID_TOKEN']);
const SESSION_ENDED_CODES: ReadonlySet<string> = new Set([
  'SESSION_REVOKED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_DELETED',
]);

async function sendWithToken(request: HttpRequest, accessToken: string): Promise<unknown> {
  try {
    return await sendRequest({ ...request, accessToken });
  } catch (error) {
    const appError = toAppError(error);
    if (SESSION_ENDED_CODES.has(appError.options.serverCode ?? '')) {
      await endSession(appError);
    }
    throw appError;
  }
}

/** Refreshes and repeats the request once when the backend says the access token expired. */
async function sendAuthenticated(request: HttpRequest): Promise<unknown> {
  const usedToken = getFreshAccessToken() ?? (await refreshAccessToken());
  try {
    return await sendWithToken(request, usedToken);
  } catch (error) {
    const { status, serverCode = '' } = toAppError(error).options;
    if (status !== 401 || !REFRESHABLE_CODES.has(serverCode)) {
      throw error;
    }
    // Another request may have refreshed already while this one was in flight.
    const currentToken = getFreshAccessToken();
    const newToken =
      currentToken && currentToken !== usedToken ? currentToken : await refreshAccessToken();
    return sendWithToken(request, newToken);
  }
}

type RequestOptions = Pick<HttpRequest, 'params' | 'headers' | 'signal' | 'timeoutMs'> & {
  /** Set on endpoints that need no login. A 401 from them never starts a refresh. */
  isPublic?: boolean;
};
type WithSchema<Schema extends z.ZodType> = RequestOptions & { schema: Schema };

async function send<Schema extends z.ZodType>(
  method: HttpMethod,
  path: ApiPath,
  body: unknown,
  { schema, isPublic, ...options }: RequestOptions & { schema?: Schema } = {},
): Promise<z.output<Schema> | void> {
  const request: HttpRequest = { ...options, method, path, body };
  const data = await (isPublic ? sendRequest(request) : sendAuthenticated(request));
  try {
    return schema?.parse(data);
  } catch (error) {
    throw toAppError(error);
  }
}

/** With a schema, resolves with the checked data. Without one, resolves with nothing. */
type SendWithoutBody = {
  <Schema extends z.ZodType>(path: ApiPath, options: WithSchema<Schema>): Promise<z.output<Schema>>;
  (path: ApiPath, options?: RequestOptions): Promise<void>;
};
type SendWithBody = {
  <Schema extends z.ZodType>(
    path: ApiPath,
    body: unknown,
    options: WithSchema<Schema>,
  ): Promise<z.output<Schema>>;
  (path: ApiPath, body?: unknown, options?: RequestOptions): Promise<void>;
};

const withoutBody = (method: HttpMethod) =>
  ((path: ApiPath, options?: RequestOptions) =>
    send(method, path, undefined, options)) as SendWithoutBody;
const withBody = (method: HttpMethod) =>
  ((path: ApiPath, body?: unknown, options?: RequestOptions) =>
    send(method, path, body, options)) as SendWithBody;

/**
 * The only way features call the backend. Built on fetch. Adds the login token, refreshes it when
 * needed, and always rejects with an AppError. Pass a FormData body to upload files.
 *
 * @example
 * apiClient.get('/workouts', { schema: workoutListSchema, params: { page: 1 }, signal });
 * apiClient.post('/auth/login', body, { schema: tokenPairSchema, isPublic: true });
 */
export const apiClient = {
  get: withoutBody('GET'),
  delete: withoutBody('DELETE'),
  post: withBody('POST'),
  put: withBody('PUT'),
  patch: withBody('PATCH'),
};
