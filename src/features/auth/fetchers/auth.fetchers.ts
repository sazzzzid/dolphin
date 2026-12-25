import type { z } from 'zod';

import { apiClient } from '@/core/api';
import { tokenPairSchema, type TokenPair } from '@/core/auth';
import { AppError } from '@/core/errors';

import {
  credentialsRequestSchema,
  emailRequestSchema,
  loginRequestSchema,
  registeredAccountSchema,
  resetPasswordRequestSchema,
  verifyEmailRequestSchema,
  type EmailRequest,
  type LoginRequest,
  type RegisteredAccount,
  type RegisterRequest,
  type ResetPasswordRequest,
  type VerifyEmailRequest,
} from '../schemas/auth.schema';

/** `/auth/refresh` and `/auth/session` are not here, because only `core/auth` may call them. */
const AUTH_URLS = {
  register: '/auth/register',
  verifyEmail: '/auth/verify-email',
  resendVerification: '/auth/resend-verification',
  login: '/auth/login',
  logout: '/auth/logout',
  logoutAll: '/auth/logout-all',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
} as const;

/** The user is signed out on this phone either way, so don't keep them waiting. */
const LOGOUT_TIMEOUT_MS = 5_000;

/** Reports bad input like the backend does, so a form handles both the same way. */
function parseRequest<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fieldErrors = Object.fromEntries(
      result.error.issues.map(({ path, code }) => [path.join('.'), code]),
    );
    throw new AppError('VALIDATION', 'Invalid request', { fieldErrors });
  }
  return result.data;
}

// No login needed

export async function register(input: RegisterRequest): Promise<RegisteredAccount> {
  const body = parseRequest(credentialsRequestSchema, input);
  return apiClient.post(AUTH_URLS.register, body, {
    schema: registeredAccountSchema,
    isPublic: true,
  });
}

export async function verifyEmail(input: VerifyEmailRequest): Promise<void> {
  const body = parseRequest(verifyEmailRequestSchema, input);
  return apiClient.post(AUTH_URLS.verifyEmail, body, { isPublic: true });
}

export async function resendVerification(input: EmailRequest): Promise<void> {
  const body = parseRequest(emailRequestSchema, input);
  return apiClient.post(AUTH_URLS.resendVerification, body, { isPublic: true });
}

export async function login(input: LoginRequest): Promise<TokenPair> {
  const body = parseRequest(loginRequestSchema, input);
  return apiClient.post(AUTH_URLS.login, body, { schema: tokenPairSchema, isPublic: true });
}

export async function forgotPassword(input: EmailRequest): Promise<void> {
  const body = parseRequest(emailRequestSchema, input);
  return apiClient.post(AUTH_URLS.forgotPassword, body, { isPublic: true });
}

export async function resetPassword(input: ResetPasswordRequest): Promise<void> {
  const body = parseRequest(resetPasswordRequestSchema, input);
  return apiClient.post(AUTH_URLS.resetPassword, body, { isPublic: true });
}

// Access token needed

/** The backend rejects a missing body, so this sends `{}`. */
export async function logout(): Promise<void> {
  return apiClient.post(AUTH_URLS.logout, {}, { timeoutMs: LOGOUT_TIMEOUT_MS });
}

/** The backend rejects a missing body, so this sends `{}`. */
export async function logoutAll(): Promise<void> {
  return apiClient.post(AUTH_URLS.logoutAll, {});
}
