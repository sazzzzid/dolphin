import { useSessionStore } from '@/core/auth';

/** The email to fill in: who is signed in or was before, or the last one typed. */
export function useKnownEmail(): string {
  return useSessionStore((session) => {
    if (session.status === 'signedIn') return session.user.email;
    return session.status === 'signedOut' ? (session.email ?? '') : '';
  });
}
