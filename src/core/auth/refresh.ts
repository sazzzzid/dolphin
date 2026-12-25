import { AppError, toAppError } from '../errors';
import { sendRequest } from '../api/http';

import {
  clearTokens,
  getRefreshToken,
  saveTokens,
  tokenPairSchema,
  type TokenPair,
} from './tokens';

/**
 * The backend accepts a used refresh token again for 10 seconds, in case its response was lost. The
 * timeout must stay well under that, or the retry below looks like a stolen token and ends the session.
 */
const REFRESH_TIMEOUT_MS = 4_000;

/** This login is over, whichever token was sent. */
export const LOGIN_ENDED_CODES: ReadonlySet<string> = new Set([
  'SESSION_REVOKED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_DELETED',
  'EMAIL_NOT_VERIFIED',
]);
/** Only this token is over. For an access token that means "refresh", for a refresh token the end. */
export const TOKEN_ENDED_CODES: ReadonlySet<string> = new Set(['SESSION_EXPIRED', 'INVALID_TOKEN']);

type SessionEndedListener = (error: AppError) => void;
let sessionEndedListener: SessionEndedListener | null = null;

/** The session manager listens here to sign the user out. */
export function setSessionEndedListener(listener: SessionEndedListener | null): void {
  sessionEndedListener = listener;
}

export async function endSession(error: AppError): Promise<void> {
  try {
    await clearTokens();
  } finally {
    sessionEndedListener?.(error);
  }
}

/** Uses sendRequest, not apiClient, so a failing refresh can never start another refresh. */
async function requestTokens(refreshToken: string): Promise<TokenPair> {
  const data = await sendRequest({
    method: 'POST',
    path: '/auth/refresh',
    body: { refreshToken },
    timeoutMs: REFRESH_TIMEOUT_MS,
  });
  return tokenPairSchema.parse(data);
}

async function requestTokensWithRetry(refreshToken: string): Promise<TokenPair> {
  try {
    return await requestTokens(refreshToken);
  } catch (error) {
    const { code } = toAppError(error);
    if (code !== 'NETWORK' && code !== 'TIMEOUT') {
      throw error;
    }
    return requestTokens(refreshToken);
  }
}

/** The old token no longer works, so a new one that can't be stored means signing in again. */
async function saveTokensOrEndSession(pair: TokenPair): Promise<void> {
  try {
    await saveTokens(pair);
  } catch (cause) {
    const error = new AppError('UNAUTHORIZED', 'Could not store the refreshed token', { cause });
    await endSession(error);
    throw error;
  }
}

async function doRefresh(): Promise<string> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    throw new AppError('UNAUTHORIZED', 'No refresh token');
  }

  try {
    const pair = await requestTokensWithRetry(refreshToken);
    // The user may have logged out while this was in flight. Don't sign them back in.
    if ((await getRefreshToken()) !== refreshToken) {
      throw new AppError('CANCELLED', 'Signed out during refresh');
    }
    await saveTokensOrEndSession(pair);
    return pair.accessToken;
  } catch (error) {
    const appError = toAppError(error);
    const { serverCode = '' } = appError.options;
    // Only a rejection from the server ends the session. Being offline never does.
    const isRejected = LOGIN_ENDED_CODES.has(serverCode) || TOKEN_ENDED_CODES.has(serverCode);
    // Someone else may have signed in while this was in flight. Leave their login alone.
    if (isRejected && (await getRefreshToken()) === refreshToken) {
      await endSession(appError);
    }
    throw appError;
  }
}

let refreshPromise: Promise<string> | null = null;

/** Every caller shares one refresh, because each refresh token works only once. */
export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= doRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}
