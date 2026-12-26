import { createContext, useContext } from 'react';

import type { ProfileAnswers } from '../schemas/answers.schema';
import type { ProfileStep } from '../steps';
import type { SaveState } from '../types/saveQueue.types';

export type ProfileState = {
  /** The saved answers with the unsaved ones on top. Empty until `useProfileLoading` is ready. */
  answers: ProfileAnswers;
  /** Answers that the backend didn't accept. */
  refused: ProfileAnswers;
  /** The question to ask again, because its answer was refused. */
  refusedStep: ProfileStep | null;
  saveState: SaveState;
  /** Saves in the background. Returns all answers as they are now. */
  save: (added: ProfileAnswers) => ProfileAnswers;
  /** Tries again to save what is unsaved. */
  retry: () => void;
};

export const NO_PROFILE: ProfileState = {
  answers: {},
  refused: {},
  refusedStep: null,
  saveState: 'saved',
  save: (added) => added,
  retry: () => {},
};

export const ProfileContext = createContext<ProfileState>(NO_PROFILE);

/** The answers of the signed-in user. */
export function useProfile(): ProfileState {
  return useContext(ProfileContext);
}
