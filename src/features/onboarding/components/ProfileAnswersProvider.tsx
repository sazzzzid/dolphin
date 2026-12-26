import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';

import { useSessionStore } from '@/core/auth';

import { ProfileAnswersContext } from '../hooks/useProfileAnswers';
import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { readAnswers, writeAnswers } from '../services/answersStorage.service';

/**
 * Holds the answers of profile setup for all signed-in pages. Not a Zustand store, because they are
 * personal: here they are gone from memory as soon as the signed-in pages close.
 */
export function ProfileAnswersProvider({ children }: { children: ReactNode }): ReactElement {
  const userId = useSessionStore((state) => (state.status === 'signedIn' ? state.user.id : null));
  const [answers, setAnswers] = useState<ProfileAnswers | null>(null);
  /** Two answers can be saved before the next render. */
  const latest = useRef<ProfileAnswers>({});
  /** One write after the other, so an old one can't end up last. */
  const lastWrite = useRef(Promise.resolve());

  useEffect(() => {
    if (!userId) return undefined;
    let isCurrent = true;
    const load = async () => {
      const stored = await readAnswers(userId);
      if (!isCurrent) return;
      latest.current = stored;
      setAnswers(stored);
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const save = (added: ProfileAnswers) => {
    const next = { ...latest.current, ...added };
    latest.current = next;
    setAnswers(next);
    if (!userId) return;
    const previousWrite = lastWrite.current;
    const write = async () => {
      await previousWrite;
      // Signing out has wiped the storage, and a late write would bring the answers back.
      const session = useSessionStore.getState();
      if (session.status === 'signedIn' && session.user.id === userId) {
        await writeAnswers(userId, next);
      }
    };
    lastWrite.current = write();
  };

  return (
    <ProfileAnswersContext value={{ isLoaded: answers !== null, answers: answers ?? {}, save }}>
      {children}
    </ProfileAnswersContext>
  );
}
