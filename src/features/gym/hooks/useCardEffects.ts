import { useMembershipCard } from './useMembershipCard';

type CardEffects = {
  /** Grows for a moment, such as when an answer arrives in the card. */
  pulse: () => void;
  /** Lets a light sweep over the card. */
  shine: () => void;
};

/** What other features can do with the membership card. */
export function useCardEffects(): CardEffects {
  const { pulse, shine } = useMembershipCard().motion;

  return { pulse, shine };
}
