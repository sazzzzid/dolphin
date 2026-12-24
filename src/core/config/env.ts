import Constants from 'expo-constants';
import { z } from 'zod';

const envSchema = z
  .object({
    EXPO_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']),
    EXPO_PUBLIC_API_URL: z
      .url({ protocol: /^https?$/ })
      .transform((url) => url.replace(/\/+$/, '')),
  })
  .refine(
    (env) =>
      env.EXPO_PUBLIC_APP_ENV === 'development' || env.EXPO_PUBLIC_API_URL.startsWith('https://'),
    { path: ['EXPO_PUBLIC_API_URL'], message: 'Must use https outside development' },
  );

export type Env = z.output<typeof envSchema>;

export function parseEnv(raw: unknown): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables. Copy .env.example to .env.local.\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

const LOCALHOST_ORIGIN = /^(https?:\/\/)(?:localhost|127\.0\.0\.1)(?=[:/]|$)/;
const IPV4_HOST = /^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/;

/**
 * On a phone or Android emulator, "localhost" is the device itself. Metro already knows this
 * computer's network address, so reuse it.
 */
export function resolveDevApiUrl(apiUrl: string, metroHost: string | undefined): string {
  const address = metroHost?.match(IPV4_HOST)?.[1];
  return address ? apiUrl.replace(LOCALHOST_ORIGIN, `$1${address}`) : apiUrl;
}

// Expo only inlines EXPO_PUBLIC_* when each one is read by its full name.
export const env = parseEnv({
  EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
});

const API_VERSION = 'v1';
const apiOrigin = __DEV__
  ? resolveDevApiUrl(env.EXPO_PUBLIC_API_URL, Constants.expoConfig?.hostUri)
  : env.EXPO_PUBLIC_API_URL;

export const API_BASE_URL = `${apiOrigin}/${API_VERSION}`;
