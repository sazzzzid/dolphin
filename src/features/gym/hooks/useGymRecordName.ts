import { useMembershipCard } from './useMembershipCard';

/** The name in the gym's record, once the gym has approved the request. */
export function useGymRecordName(): string | null {
  const { joinStep } = useMembershipCard();

  return joinStep?.step === 'approved' ? joinStep.request.memberName : null;
}
