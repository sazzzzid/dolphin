import { createContext, useContext } from 'react';

import type { ProfileAnswers } from '../schemas/profileSetup.schema';

export type ProfileAnswersState = {
  /** `false` for the moment it takes to read the phone's storage. */
  isLoaded: boolean;
  answers: ProfileAnswers;
  /** Adds to the answers, and keeps them on the phone. */
  save: (answers: ProfileAnswers) => void;
};

export const ProfileAnswersContext = createContext<ProfileAnswersState | null>(null);

export function useProfileAnswers(): ProfileAnswersState {
  const state = useContext(ProfileAnswersContext);
  if (!state) throw new Error('useProfileAnswers needs a ProfileAnswersProvider');
  return state;
}
