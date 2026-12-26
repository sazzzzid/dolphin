import { z } from 'zod';

import { apiClient } from '../api/client';
import { type AppError, toAppError } from '../errors';
import { queryClient } from '../query/client';
import { kvStorage } from '../storage/kv';
import { secureStorage } from '../storage/secure';

import { setSessionEndedListener } from './refresh';
import { type SessionEndReason, type SessionState, useSessionStore } from './session.store';
import { clearTokens, getRefreshToken, saveTokens, type TokenPair } from './tokens';

const INSTALLED_KEY = 'is_installed';

const sessionReplySchema = z.object({
  user: z.object({ id: z.uuid(), email: z.string() }),
});

const REASON_BY_CODE: Partial<Record<string, SessionEndReason>> = {
  SESSION_REVOKED: 'revoked',
  EMAIL_NOT_VERIFIED: 'revoked',
  ACCOUNT_SUSPENDED: 'suspended',
  ACCOUNT_DELETED: 'deleted',
};

const { LAST_EMAIL, PROFILE_ANSWERS } = secureStorage.keys;

/** A copy of the stored one, so it is there at once when a session ends. */
let lastEmail: string | null = null;

function setSession(state: SessionState): void {
  useSessionStore.setState(state, true);
}

function endLocally(reason: SessionEndReason | null): void {
  queryClient.clear();
  setSession({ status: 'signedOut', reason, email: lastEmail });
}

async function rememberEmail(email: string | null): Promise<void> {
  lastEmail = email;
  try {
    await (email ? secureStorage.set(LAST_EMAIL, email) : secureStorage.remove(LAST_EMAIL));
  } catch {
    // Only a convenience. The user can type it, so it must never stop them signing in or out.
  }
}

/** What this phone knows about the user besides the login. */
async function forgetPersonalData(): Promise<void> {
  await rememberEmail(null);
  await secureStorage.remove(PROFILE_ANSWERS);
}

/** While true, a session that turns out to be over needs no explanation: the user is leaving. */
let isSigningOut = false;

setSessionEndedListener((error: AppError) => {
  if (isSigningOut) return;
  const reason = REASON_BY_CODE[error.options.serverCode ?? ''] ?? 'expired';
  if (reason === 'deleted') void forgetPersonalData();
  endLocally(reason);
});

/** iOS keeps the Keychain when an app is deleted, so a new install could find an old login. */
async function forgetPreviousInstall(): Promise<void> {
  if (await kvStorage.getItem(INSTALLED_KEY)) return;
  await clearTokens();
  await forgetPersonalData();
  await kvStorage.setItem(INSTALLED_KEY, 'true');
}

async function hasStoredLogin(): Promise<boolean> {
  try {
    await forgetPreviousInstall();
    lastEmail = await secureStorage.get(LAST_EMAIL);
    return (await getRefreshToken()) !== null;
  } catch {
    // The secure store can't be read. Signing in again works; a launch error never would.
    return false;
  }
}

/** Unlike `hasStoredLogin`, a store that can't be read counts as yes, so the user can try again. */
async function mayHaveLogin(): Promise<boolean> {
  try {
    return (await getRefreshToken()) !== null;
  } catch {
    return true;
  }
}

/** Asks the backend who is signed in. Refreshes the tokens when needed. */
function fetchSession(): Promise<z.output<typeof sessionReplySchema>> {
  return apiClient.get('/auth/session', { schema: sessionReplySchema });
}

async function loadUser(): Promise<void> {
  try {
    const { user } = await fetchSession();
    setSession({ status: 'signedIn', user });
    await rememberEmail(user.email);
  } catch (error) {
    // No token left means the backend rejected it, and the listener above has signed the user out.
    if (!(await mayHaveLogin())) return;
    // Anything else keeps the login, so the user can try again.
    setSession({ status: toAppError(error).code === 'NETWORK' ? 'offline' : 'failed' });
  }
}

/** Call on launch, and again when the user retries. */
export async function startSession(): Promise<void> {
  if (!(await hasStoredLogin())) {
    setSession({ status: 'signedOut', reason: null, email: lastEmail });
    return;
  }
  setSession({ status: 'restoring' });
  await loadUser();
}

/** Finds out if this login was ended somewhere else, such as by a password reset. */
export async function checkSession(): Promise<void> {
  if (useSessionStore.getState().status !== 'signedIn') return;
  try {
    await fetchSession();
  } catch {
    // If the backend ended it, the listener above has signed the user out. Any other failure, such
    // as being offline, says nothing about the login.
  }
}

/** Call when the app comes back to the front. */
export async function resumeSession(): Promise<void> {
  if (useSessionStore.getState().status === 'offline') {
    await startSession();
  } else {
    await checkSession();
  }
}

/** Call with the tokens from login. Rejects if the device can't store them. */
export async function signIn(tokens: TokenPair): Promise<void> {
  await saveTokens(tokens);
  await loadUser();
}

/** Call once the user has been told, so the message doesn't come back later. */
export function forgetEndReason(): void {
  const session = useSessionStore.getState();
  if (session.status === 'signedOut') {
    setSession({ ...session, reason: null });
  }
}

/** Carries the email between the signed-out screens. In memory only, and never in a link. */
export function setSignInEmail(email: string): void {
  const session = useSessionStore.getState();
  if (session.status === 'signedOut') {
    setSession({ ...session, email });
  }
}

/**
 * Forgets the user on this device, whatever `tellBackend` does. It runs first, while there is still a
 * token to send.
 */
export async function signOut(tellBackend?: () => Promise<void>): Promise<void> {
  isSigningOut = true;
  try {
    await tellBackend?.();
  } finally {
    isSigningOut = false;
    await forgetUser();
  }
}

async function forgetUser(): Promise<void> {
  try {
    // The login first. If something fails after that, the user is still signed out.
    await clearTokens();
    await forgetPersonalData();
  } finally {
    endLocally(null);
  }
}
