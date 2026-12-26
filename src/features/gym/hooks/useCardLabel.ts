import { toCardLabel } from '../services/joinRequest.service';
import { useMembershipCard } from './useMembershipCard';

/** What the membership card says, for screen readers. */
export function useCardLabel(): string {
  const { joinStep } = useMembershipCard();

  return joinStep && joinStep.step !== 'codes'
    ? toCardLabel(joinStep.request)
    : 'Your membership card. No gym yet';
}
