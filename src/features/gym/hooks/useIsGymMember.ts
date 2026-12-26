import { useMembershipCard } from './useMembershipCard';

/** `true` once a gym has approved the request. */
export function useIsGymMember(): boolean {
  return useMembershipCard().joinStep?.step === 'approved';
}
