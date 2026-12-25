import { z } from 'zod';

import { serverNowMs } from '../api/serverClock';
import { secureStorage } from '../storage/secure';

export const tokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime(),
});

export type TokenPair = z.output<typeof tokenPairSchema>;

type AccessToken = { value: string; expiresAtMs: number };

/** Refresh this long before the access token really expires. */
const REFRESH_MARGIN_MS = 60_000;

/** Memory only. The refresh token is the only token written to the device. */
let accessToken: AccessToken | null = null;

export async function saveTokens(pair: TokenPair): Promise<void> {
  await secureStorage.set(secureStorage.keys.REFRESH_TOKEN, pair.refreshToken);
  accessToken = {
    value: pair.accessToken,
    expiresAtMs: Date.parse(pair.accessTokenExpiresAt),
  };
}

export async function clearTokens(): Promise<void> {
  accessToken = null;
  await secureStorage.remove(secureStorage.keys.REFRESH_TOKEN);
}

export function getRefreshToken(): Promise<string | null> {
  return secureStorage.get(secureStorage.keys.REFRESH_TOKEN);
}

/** False once someone signed out, signed in again, or the token was refreshed. */
export function isCurrentAccessToken(value: string): boolean {
  return accessToken?.value === value;
}

/** The access token, or null when it is missing or about to expire. */
export function getFreshAccessToken(): string | null {
  if (!accessToken || accessToken.expiresAtMs - REFRESH_MARGIN_MS <= serverNowMs()) {
    return null;
  }
  return accessToken.value;
}
