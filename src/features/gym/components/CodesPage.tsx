import type { ReactElement } from 'react';
import { View } from 'react-native';

import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { haptics } from '@/core/haptics';
import { FormError } from '@/shared/components/form/FormError';
import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Button } from '@/shared/components/ui';
import { useErrorText, useSubmitOnce } from '@/shared/hooks';
import { cn } from '@/shared/utils/cn';
import { formatCountdown, useCountdown } from '@/features/auth';

import { useCardWidth } from '../hooks/useCardWidth';
import { useMembershipCard } from '../hooks/useMembershipCard';
import { useSendJoinRequest } from '../hooks/useSendJoinRequest';
import { pressKey } from '../services/codes.service';
import {
  findCodeProblem,
  type SendProblem,
  toRefusalProblem,
  toSendProblem,
} from '../services/joinRequest.service';
import { CardPage } from './CardPage';
import { CodeFields } from './CodeFields';
import { CodeKeypad } from './CodeKeypad';
import { JoinHeader } from './JoinHeader';

/** Type the two codes from the gym. */
export function CodesPage({ hasEntrance }: { hasEntrance: boolean }): ReactElement {
  const { t } = useTranslation(['gym', 'common']);
  const toErrorText = useErrorText();
  const { motion, draft, changeDraft, problem, setProblem } = useMembershipCard();
  const { mutateAsync: send, isPending: isSending } = useSendJoinRequest();
  const { secondsLeft, start: startLockout } = useCountdown();
  const { codes: cardWidth, isRoomy } = useCardWidth();
  const isLockedOut = secondsLeft > 0;
  const isComplete = findCodeProblem(draft) === null;

  const showProblem = (next: SendProblem) => {
    const [firstField] = next.fields;
    if (firstField) {
      if (next.fields.length === 1) {
        changeDraft((current) => ({ ...current, activeField: firstField }));
      }
      motion.shake();
    }
    if (next.retryAfterSec) startLockout(next.retryAfterSec);
    haptics.error();
    setProblem(next);
  };

  const submit = useSubmitOnce(async () => {
    const { gymCode, memberCode } = draft;
    const codeProblem = findCodeProblem({ gymCode, memberCode });
    if (codeProblem) {
      showProblem(codeProblem);
      return;
    }
    setProblem(null);
    try {
      const reply = await send({ gymCode, memberCode });
      if (reply.status === 'refused') showProblem(toRefusalProblem(reply.reason));
    } catch (error) {
      showProblem(toSendProblem(error));
    }
  });

  const getSendTitle = () => {
    if (isLockedOut) return t('common:tryAgainIn', { time: formatCountdown(secondsLeft) });
    return problem?.isOffline ? t('common:tryAgain') : t('codes.send');
  };

  return (
    <CardPage
      cardWidth={cardWidth}
      isEndNeeded={isComplete || problem !== null}
      header={
        <SlideIn order={0} direction={hasEntrance ? 'forward' : null}>
          <View className={isRoomy ? 'pb-5' : 'pb-3'}>
            <JoinHeader title={t('codes.title')} description={t('codes.description')} />
          </View>
        </SlideIn>
      }
      cardFields={<CodeFields isLocked={isSending} />}
      footer={
        <CodeKeypad
          isRoomy={isRoomy}
          onPress={(key) => {
            if (!isSending) changeDraft((current) => pressKey(current, key));
          }}
        />
      }
    >
      {/* On a normal phone the message has its own space, so nothing moves. */}
      <View className={cn('px-2 pb-3 pt-1', isRoomy && 'min-h-16')}>
        <FormError message={toErrorText(problem?.message)} />
      </View>
      <Button
        title={getSendTitle()}
        isLoading={isSending}
        disabled={isLockedOut}
        onPress={submit}
      />
      <View className="min-h-12 items-center">
        {isSending ? null : (
          <Button
            title={t('codes.skip')}
            variant="link"
            onPress={() =>
              router.navigate({ pathname: '/profile-setup/[step]', params: { step: 'name' } })
            }
          />
        )}
      </View>
    </CardPage>
  );
}
