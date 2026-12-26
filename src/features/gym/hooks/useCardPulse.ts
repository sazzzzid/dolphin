import { useMembershipCard } from './useMembershipCard';

/** Makes the membership card grow for a moment, such as when an answer arrives in it. */
export function useCardPulse(): () => void {
  return useMembershipCard().motion.pulse;
}
