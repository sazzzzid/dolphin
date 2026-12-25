import { create } from 'zustand';

export type SessionUser = { id: string; email: string };

/** Why the backend ended a session. `null` when the user signed out or never signed in. */
export type SessionEndReason = 'expired' | 'revoked' | 'suspended' | 'deleted';

export type SessionState =
  /** Reading the stored token. Takes milliseconds, so the splash screen stays up. */
  | { status: 'starting' }
  /** There is a stored token, and the backend is checking it. */
  | { status: 'restoring' }
  /** Still signed in, but the backend can't be reached or didn't answer properly. */
  | { status: 'offline' | 'failed' }
  /** `email` fills in the forms: who was signed in before, or the last one typed. */
  | { status: 'signedOut'; reason: SessionEndReason | null; email: string | null }
  | { status: 'signedIn'; user: SessionUser };

/** Read it with a selector. Only `session.ts` changes it. Never holds tokens. */
export const useSessionStore = create<SessionState>()(() => ({ status: 'starting' }));
