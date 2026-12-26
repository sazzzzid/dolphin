import { type ReactElement, useEffect, useEffectEvent, useState } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { Keyframe, useReducedMotion } from 'react-native-reanimated';

import { haptics } from '@/core/haptics';
import { Button, Text } from '@/shared/components/ui';
import { useAnnounce } from '@/shared/hooks';
import { motion } from '@/shared/theme';
import { EASE_OUT } from '@/shared/theme/motion';

import { useAfterGym } from '../hooks/useAfterGym';
import { CELEBRATION_MS } from '../hooks/useCelebration';
import { useCardWidth } from '../hooks/useCardWidth';
import { useMembershipCard } from '../hooks/useMembershipCard';
import { toCardLabel } from '../services/joinRequest.service';
import { CardPage } from './CardPage';

import type { JoinRequest } from '../types/joinRequest.types';

/** Comes up when the stamp has hit the card. */
const HEADLINE_IN = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 36 }, { scale: 0.92 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EASE_OUT },
})
  .duration(motion.gentle)
  .delay(CELEBRATION_MS.landing);

/** The gym said yes. */
export function ApprovedPage({ request }: { request: JoinRequest }): ReactElement {
  const { t } = useTranslation(['gym']);
  const { motion: cardMotion, isJustApproved } = useMembershipCard();
  // Coming back to this page later doesn't repeat it.
  const [isNews] = useState(isJustApproved && !cardMotion.hasStamped);
  const isMotionReduced = useReducedMotion();
  const { result: cardWidth } = useCardWidth();
  const { isSetUp, goOn } = useAfterGym();
  const message = t(isSetUp ? 'approved.messageSetUp' : 'approved.message', {
    gymName: request.gymName,
  });

  useAnnounce(t('approved.announcement', { message }));

  const celebrate = useEffectEvent(() =>
    isNews ? cardMotion.celebrate(haptics.success) : undefined,
  );
  useEffect(() => celebrate(), []);

  return (
    <CardPage
      cardWidth={cardWidth}
      cardLabel={toCardLabel(request, t)}
      header={<View className="min-h-16 flex-1" />}
      footer={
        <View className="px-4 pb-2 pt-3">
          <Button
            title={isSetUp ? t('approved.goHome') : t('approved.setUpProfile')}
            onPress={goOn}
          />
        </View>
      }
    >
      <Animated.View entering={isNews && !isMotionReduced ? HEADLINE_IN : undefined}>
        <View className="items-center gap-2 pt-12">
          <Text variant="display" className="text-center">
            {t('approved.title')}
          </Text>
          <Text className="text-center text-foreground-secondary">{message}</Text>
        </View>
      </Animated.View>
      <View className="min-h-4 flex-1" />
    </CardPage>
  );
}
