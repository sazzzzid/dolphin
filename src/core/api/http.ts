import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { z } from 'zod';

import { API_BASE_URL } from '../config';
import { AppError, appErrorFromResponse, toAppError } from '../errors';

import { syncServerClock } from './serverClock';

const DEFAULT_TIMEOUT_MS = 15_000;
const NO_CONTENT_STATUS = 204;

const successEnvelopeSchema = z.object({ success: z.literal(true), data: z.unknown() });

type QueryValue = string | number | boolean | null | undefined;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
/** Always starts with "/", so a request can only go to our own backend. */
export type ApiPath = `/${string}`;
export type QueryParams = Record<string, QueryValue | readonly QueryValue[]>;

export type HttpRequest = {
  method: HttpMethod;
  path: ApiPath;
  body?: unknown;
  params?: QueryParams;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  accessToken?: string;
};

/** Arrays become ?tag=a&tag=b. Empty values are left out. */
function toQueryString(params: QueryParams = {}): string {
  const pairs = Object.entries(params).flatMap(([key, value]) =>
    [value]
      .flat()
      .filter((item) => item !== null && item !== undefined)
      .map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`),
  );
  return pairs.length > 0 ? `?${pairs.join('&')}` : '';
}

function toFetchOptions({ method, body, headers, accessToken }: HttpRequest): RequestInit {
  // For FormData, fetch must set Content-Type itself, because it includes the boundary.
  const isJson = body !== undefined && !(body instanceof FormData);
  return {
    method,
    headers: {
      Accept: 'application/json',
      'X-App-Version': Constants.expoConfig?.version ?? 'unknown',
      'X-Platform': Platform.OS,
      ...(isJson && { 'Content-Type': 'application/json' }),
      ...headers,
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
  };
}

type RawReply = { status: number; isOk: boolean; text: string; retryAfter: string | null };

/** fetch has no timeout, so this adds one. It covers reading the body too. */
async function fetchWithTimeout(request: HttpRequest): Promise<RawReply> {
  const { path, params, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = request;
  // Built before the try, so a mistake in a request is never reported as "offline".
  const url = `${API_BASE_URL}${path}${toQueryString(params)}`;
  const options = toFetchOptions(request);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  let hasTimedOut = false;
  const timer = setTimeout(() => {
    hasTimedOut = true;
    controller.abort();
  }, timeoutMs);

  if (signal?.aborted) {
    cancel();
  }
  signal?.addEventListener('abort', cancel);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    syncServerClock(response.headers.get('date'));
    return {
      status: response.status,
      isOk: response.ok,
      text: await response.text(),
      retryAfter: response.headers.get('retry-after'),
    };
  } catch {
    if (hasTimedOut) {
      throw new AppError('TIMEOUT', 'Request timed out');
    }
    if (signal?.aborted) {
      throw new AppError('CANCELLED', 'Request cancelled');
    }
    throw new AppError('NETWORK', 'No response from the server');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Sends one request. Resolves with the `data` of `{ success: true, message, data }`, and always
 * rejects with an AppError. Knows nothing about login.
 */
export async function sendRequest(request: HttpRequest): Promise<unknown> {
  const { status, isOk, text, retryAfter } = await fetchWithTimeout(request);
  if (!isOk) {
    throw appErrorFromResponse(status, parseJson(text), retryAfter);
  }
  if (status === NO_CONTENT_STATUS) {
    return null;
  }
  try {
    return successEnvelopeSchema.parse(parseJson(text)).data;
  } catch (error) {
    throw toAppError(error);
  }
}
