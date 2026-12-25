import { z } from 'zod';

import { APP_VERSION_MAX_LENGTH, AUTH_ERRORS } from '../constants';

/** Mirrors `dolphin-backend/openapi/v1.json`. */
const emailSchema = z.string().min(1).max(2048);
const passwordSchema = z.string().min(12).max(128);
const tokenSchema = z.string().min(1).max(512);

// Requests

export const credentialsRequestSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginRequestSchema = credentialsRequestSchema.extend({
  device: z
    .object({
      deviceId: z.string().max(128).optional(),
      platform: z.enum(['ios', 'android']).optional(),
      appVersion: z.string().max(APP_VERSION_MAX_LENGTH).optional(),
    })
    .optional(),
});

export const emailRequestSchema = z.object({ email: emailSchema });
export const verifyEmailRequestSchema = z.object({ token: tokenSchema });

export const resetPasswordRequestSchema = z.object({
  token: tokenSchema,
  newPassword: passwordSchema,
});

export type RegisterRequest = z.input<typeof credentialsRequestSchema>;
export type LoginRequest = z.input<typeof loginRequestSchema>;
export type EmailRequest = z.input<typeof emailRequestSchema>;
export type VerifyEmailRequest = z.input<typeof verifyEmailRequestSchema>;
export type ResetPasswordRequest = z.input<typeof resetPasswordRequestSchema>;

// Forms

/**
 * Accepts what the backend accepts before the @, and leaves the domain to the backend. It allows
 * more than Zod's own check, such as "a&b@example.com" and "maya@münchen.de".
 */
const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[^\s@]+\.[^\s@.]{2,}$/;

export const registerFormSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, AUTH_ERRORS.emailInvalid)
    .regex(EMAIL_PATTERN, AUTH_ERRORS.emailInvalid),
  password: z.string().min(12, AUTH_ERRORS.passwordLength).max(128, AUTH_ERRORS.passwordLength),
});

/** Only checks that there is a password. A wrong length gets the same answer as a wrong password. */
export const loginFormSchema = registerFormSchema.extend({
  password: z.string().min(1, AUTH_ERRORS.passwordMissing),
});

export const emailFormSchema = registerFormSchema.pick({ email: true });

export const resetPasswordFormSchema = z.object({
  newPassword: z
    .string()
    .min(12, AUTH_ERRORS.passwordTooShort)
    .max(128, AUTH_ERRORS.passwordTooLong),
});

export type RegisterFormInput = z.input<typeof registerFormSchema>;
export type LoginFormInput = z.input<typeof loginFormSchema>;
export type LoginFormValues = z.output<typeof loginFormSchema>;
export type ResetPasswordFormInput = z.input<typeof resetPasswordFormSchema>;
export type EmailFormInput = z.input<typeof emailFormSchema>;

// Responses

export const registeredAccountSchema = z.object({
  userId: z.uuid(),
  email: z.string(),
  emailVerified: z.boolean(),
});

export type RegisteredAccount = z.output<typeof registeredAccountSchema>;
