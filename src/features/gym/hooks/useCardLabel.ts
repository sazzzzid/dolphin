import { useTranslation } from 'react-i18next';

import { toCardLabel } from '../services/joinRequest.service';
import { useMembershipCard } from './useMembershipCard';

/** What the membership card says, for screen readers. */
export function useCardLabel(): string {
  const { t } = useTranslation(['gym']);
  const { joinStep } = useMembershipCard();

  return joinStep && joinStep.step !== 'codes'
    ? toCardLabel(joinStep.request, t)
    : t('card.labelWithoutGym');
}
