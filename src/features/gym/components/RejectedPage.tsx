import type { ReactElement } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Button, Text } from '@/shared/components/ui';

import { useCardWidth } from '../hooks/useCardWidth';
import { useMembershipCard } from '../hooks/useMembershipCard';
import { type JoinStep, toCardLabel } from '../services/joinRequest.service';
import { CardPage } from './CardPage';
import { SignOutButton } from './SignOutButton';

type RejectedPageProps = {
  request: Extract<JoinStep, { step: 'rejected' }>['request'];
  hasEntrance: boolean;
};

/** The gym said no. */
export function RejectedPage({ request, hasEntrance }: RejectedPageProps): ReactElement {
  const { t } = useTranslation(['gym']);
  const { setTryingAgain } = useMembershipCard();
  const { result: cardWidth } = useCardWidth();

  return (
    <CardPage
      cardWidth={cardWidth}
      cardLabel={toCardLabel(request, t)}
      header={
        <>
          <View className="items-end pt-2">
            <SignOutButton />
          </View>
          <View className="min-h-4 flex-1" />
        </>
      }
      footer={
        <View className="px-4 pb-2 pt-3">
          <Button title={t('rejected.sendNew')} onPress={() => setTryingAgain(true)} />
        </View>
      }
    >
      <View className="gap-5 pt-9">
        <SlideIn order={0} direction={hasEntrance ? 'forward' : null}>
          <Text variant="h1">{t('rejected.title')}</Text>
        </SlideIn>
        {request.message ? (
          <SlideIn order={1} direction={hasEntrance ? 'forward' : null}>
            <View className="gap-1 rounded-lg bg-surface px-4 py-3.5">
              <Text variant="h3">{t('rejected.gymMessage')}</Text>
              <Text variant="bodySm" className="text-foreground-secondary">
                {request.message}
              </Text>
            </View>
          </SlideIn>
        ) : null}
      </View>
      <View className="min-h-4 flex-1" />
    </CardPage>
  );
}
