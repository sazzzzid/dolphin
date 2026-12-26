import { useProfile } from '@/features/profile';

import { getFirstName } from '../services/name.service';

/** For greeting the user. `null` until the first question is answered. */
export function useFirstName(): string | null {
  return getFirstName(useProfile().answers.name);
}
