import { getFirstName } from '../services/steps.service';
import { useProfileAnswers } from './useProfileAnswers';

/** For greeting the user. `null` until the first question is answered. */
export function useFirstName(): string | null {
  return getFirstName(useProfileAnswers().answers.name);
}
