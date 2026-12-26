import { useEffect, useState } from 'react';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import { type SessionState, useSessionStore } from '@/core/auth';
import { useAppActive } from '@/shared/hooks';

import { saveProfile } from '../fetchers/profile.fetchers';
import { SaveQueue } from '../services/saveQueue.service';
import { forgetUnsaved, readUnsaved, writeUnsaved } from '../services/unsavedStorage.service';
import { profileQuery } from './useProfileQuery';

import type { ProfileAnswers } from '../schemas/answers.schema';

const isUser = (session: SessionState, userId: string): boolean =>
  session.status === 'signedIn' && session.user.id === userId;

/** Signing out and a deleted account leave nothing. After an ended login the same user may return. */
const isGoneForGood = (session: SessionState): boolean =>
  session.status === 'signedOut' && (session.reason === null || session.reason === 'deleted');

function openQueue(userId: string, stored: ProfileAnswers, queryClient: QueryClient): SaveQueue {
  const { queryKey } = profileQuery(userId);
  return new SaveQueue(stored, {
    send: saveProfile,
    getSaved: () => queryClient.getQueryData(queryKey)?.answers ?? {},
    setSaved: async (profile) => {
      // A read that started earlier may still bring the answers from before this save.
      await queryClient.cancelQueries({ queryKey });
      if (isUser(useSessionStore.getState(), userId)) queryClient.setQueryData(queryKey, profile);
    },
    reload: () => void queryClient.invalidateQueries({ queryKey }),
    keep: (unsaved) => void writeUnsaved(userId, unsaved),
  });
}

/** The queue of the signed-in user. `null` until the profile and the phone's storage are read. */
export function useSaveQueue(userId: string | null, isLoaded: boolean): SaveQueue | null {
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState<SaveQueue | null>(null);

  useEffect(() => {
    if (!userId || !isLoaded) return undefined;
    let opened: SaveQueue | null = null;
    let isClosed = false;
    const close = () => {
      isClosed = true;
      opened?.stop();
    };
    // Not only when this unmounts: a reply can arrive before React has drawn the signed-out app.
    const unsubscribe = useSessionStore.subscribe((session) => {
      if (isUser(session, userId)) return;
      close();
      // Once more after signing out, for a write that was on its way.
      if (isGoneForGood(session)) void forgetUnsaved(userId);
    });
    const open = async () => {
      const stored = await readUnsaved(userId);
      if (isClosed) return;
      opened = openQueue(userId, stored, queryClient);
      setQueue(opened);
      opened.resume();
    };
    void open();
    return () => {
      unsubscribe();
      close();
      setQueue(null);
    };
  }, [isLoaded, queryClient, userId]);

  useAppActive(() => queue?.resume());

  return queue;
}
