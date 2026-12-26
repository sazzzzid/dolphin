import { type ComponentProps, type ReactElement, useEffect, useEffectEvent, useState } from 'react';
import { View } from 'react-native';

import { useIsFocused } from 'expo-router';

import { toAppError } from '@/core/errors';
import type { Banner } from '@/shared/components/feedback/Banner';
import { BannerSlot } from '@/shared/components/feedback/BannerSlot';
import { SlideIn } from '@/shared/components/layout/SlideIn';
import { ConfirmSheet } from '@/shared/components/overlay/ConfirmSheet';
import { Button } from '@/shared/components/ui';

import { useCancelJoinRequest } from '../hooks/useCancelJoinRequest';
import { useCardWidth } from '../hooks/useCardWidth';
import { useCheckJoinRequest } from '../hooks/useCheckJoinRequest';
import { useMembershipCard } from '../hooks/useMembershipCard';
import { toCardLabel, toCheckMessage } from '../services/joinRequest.service';
import type { JoinRequest } from '../types/joinRequest.types';
import { CardPage } from './CardPage';
import { JoinHeader } from './JoinHeader';
import { JoinSteps } from './JoinSteps';

type WaitingPageProps = { request: JoinRequest; hasEntrance: boolean };

/** The request is with the gym. */
export function WaitingPage({ request, hasEntrance }: WaitingPageProps): ReactElement {
  const { motion, changeDraft } = useMembershipCard();
  const { waiting: cardWidth } = useCardWidth();
  const isFocused = useIsFocused();
  const { mutate: check, isPending: isChecking } = useCheckJoinRequest();
  const { mutate: cancel, isPending: isCancelling, isError, reset } = useCancelJoinRequest();
  const [notice, setNotice] = useState<ComponentProps<typeof Banner> | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const setFloating = useEffectEvent(motion.setFloating);
  useEffect(() => {
    if (!isFocused) return undefined;
    setFloating(true);
    return () => setFloating(false);
  }, [isFocused]);

  const checkAgain = () => {
    setNotice(null);
    check(undefined, {
      onSuccess: (answer) => {
        if (answer?.status !== 'pending') return;
        setNotice({
          variant: 'info',
          message: 'No answer yet. Your request is still with the gym.',
        });
      },
      onError: (error) => {
        const appError = toAppError(error);
        setNotice({
          variant: appError.code === 'NETWORK' ? 'offline' : 'error',
          message: toCheckMessage(appError),
        });
      },
    });
  };

  const confirmCancel = () => {
    const { gymCode, memberCode } = request;
    // The next page shows the codes again, so they can be changed.
    changeDraft(() => ({ gymCode, memberCode, activeField: 'memberCode' }));
    cancel();
  };

  const closeSheet = () => {
    setIsAsking(false);
    reset();
  };

  return (
    <>
      <CardPage
        cardWidth={cardWidth}
        cardLabel={toCardLabel(request)}
        isEndNeeded={notice !== null}
        header={
          <>
            <SlideIn order={0} direction={hasEntrance ? 'forward' : null}>
              <JoinHeader
                title="Waiting for approval"
                description="We’ll show your gym’s answer here."
              />
            </SlideIn>
            <View className="min-h-6 flex-1" />
          </>
        }
        footer={
          <View className="gap-2.5 px-4 pb-2 pt-3">
            <Button title="Check again" isLoading={isChecking} onPress={checkAgain} />
            <Button
              title="Cancel request"
              variant="secondary"
              disabled={isChecking}
              onPress={() => setIsAsking(true)}
            />
          </View>
        }
      >
        <View className="min-h-6 flex-1" />
        <SlideIn order={1} direction={hasEntrance ? 'forward' : null}>
          <View className="px-4">
            <JoinSteps />
          </View>
          <BannerSlot banner={notice} className="pt-4" />
        </SlideIn>
        <View className="min-h-4 flex-1" />
      </CardPage>
      <ConfirmSheet
        isOpen={isAsking}
        title="Cancel this request?"
        description={`${request.gymName} won’t be able to approve it. You can send a new request at any time.`}
        confirmTitle={isError ? 'Try again' : 'Cancel request'}
        cancelTitle="Keep request"
        isConfirming={isCancelling}
        error={isError ? 'We couldn’t cancel your request. Please try again.' : null}
        onConfirm={confirmCancel}
        onClose={closeSheet}
      />
    </>
  );
}
