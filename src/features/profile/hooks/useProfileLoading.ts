import { createContext, useContext } from 'react';

import type { ProfileStart } from '../services/steps.service';

export type ProfileLoading = {
  /** `signedOut` also stands for a page outside of the provider. */
  status: 'signedOut' | 'loading' | 'offline' | 'failed' | 'ready';
  /** Loads again after a failure. */
  reload: () => void;
  /** Where to go on. `null` until it is ready. */
  getStart: () => ProfileStart | null;
};

/** Apart from the answers, so the root of the app isn't drawn again with each of them. */
export const ProfileLoadingContext = createContext<ProfileLoading>({
  status: 'signedOut',
  reload: () => {},
  getStart: () => null,
});

/** If the profile is there yet, and where to go on with it. */
export function useProfileLoading(): ProfileLoading {
  return useContext(ProfileLoadingContext);
}
