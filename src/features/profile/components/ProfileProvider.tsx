import { type ReactElement, type ReactNode, useSyncExternalStore } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/core/auth';
import { toAppError } from '@/core/errors';

import { NO_PROFILE, ProfileContext, type ProfileState } from '../hooks/useProfile';
import { type ProfileLoading, ProfileLoadingContext } from '../hooks/useProfileLoading';
import { profileQuery, useProfileQuery } from '../hooks/useProfileQuery';
import { useSaveQueue } from '../hooks/useSaveQueue';
import { hasNoAnswers, listAnswered, mergeAnswers } from '../services/answers.service';
import { findStep, getProfileStart } from '../services/steps.service';

import type { SaveQueueState } from '../types/saveQueue.types';

const EMPTY_QUEUE: SaveQueueState = { unsaved: {}, refused: {}, saveState: 'saved' };
const subscribeToNothing = () => () => {};
const getEmptyQueue = () => EMPTY_QUEUE;

/** Loads the profile of the signed-in user and saves its answers, for the whole app. */
export function ProfileProvider({ children }: { children: ReactNode }): ReactElement {
  const queryClient = useQueryClient();
  const userId = useSessionStore((session) =>
    session.status === 'signedIn' ? session.user.id : null,
  );
  const { data: profile, error, isFetching, refetch } = useProfileQuery(userId);
  const queue = useSaveQueue(userId, profile !== undefined);
  const { unsaved, refused, saveState } = useSyncExternalStore(
    queue?.subscribe ?? subscribeToNothing,
    queue?.getState ?? getEmptyQueue,
    // For the server, which draws the page of an email link that opens in a browser.
    getEmptyQueue,
  );
  const isReady = profile !== undefined && queue !== null;

  const getStatus = (): ProfileLoading['status'] => {
    if (!userId) return 'signedOut';
    if (isReady) return 'ready';
    if (!error || isFetching) return 'loading';
    return toAppError(error).code === 'NETWORK' ? 'offline' : 'failed';
  };
  const status = getStatus();

  const state: ProfileState = isReady
    ? {
        answers: mergeAnswers(profile.answers, unsaved),
        refused,
        refusedStep: findStep(listAnswered(refused)),
        saveState,
        save: queue.save,
        retry: queue.retry,
      }
    : NO_PROFILE;

  // Reads the latest answers when it is called, so it doesn't change with every answer.
  const getStart = () => {
    const saved = queryClient.getQueryData(profileQuery(userId).queryKey);
    if (!saved || !queue) return null;
    const { unsaved: latest } = queue.getState();
    return getProfileStart(saved, mergeAnswers(saved.answers, latest), !hasNoAnswers(latest));
  };

  return (
    <ProfileLoadingContext value={{ status, reload: () => void refetch(), getStart }}>
      <ProfileContext value={state}>{children}</ProfileContext>
    </ProfileLoadingContext>
  );
}
