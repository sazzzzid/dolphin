import { type ReactElement, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { Screen } from '@/shared/components/layout/Screen';
import { Spinner } from '@/shared/components/ui';
import { motion, useTheme } from '@/shared/theme';
import { createPageExit } from '@/shared/theme/motion';

import { ApprovedPage } from '../components/ApprovedPage';
import { CodesPage } from '../components/CodesPage';
import { RejectedPage } from '../components/RejectedPage';
import { WaitingPage } from '../components/WaitingPage';
import { useMembershipCard } from '../hooks/useMembershipCard';
import type { JoinStep } from '../services/joinRequest.service';

/** Only seen when the backend takes long to say whether there is a request. */
function LoadingPage(): ReactElement {
  const { t } = useTranslation(['common']);
  const { colors } = useTheme();

  return (
    <Screen className="items-center justify-center">
      <Animated.View entering={FadeIn.delay(motion.base)}>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')}>
          <Spinner size={32} color={colors.primary} />
        </View>
      </Animated.View>
    </Screen>
  );
}

function JoinPage({ step, hasEntrance }: { step: JoinStep; hasEntrance: boolean }): ReactElement {
  switch (step.step) {
    case 'codes':
      return <CodesPage hasEntrance={hasEntrance} />;
    case 'waiting':
      return <WaitingPage request={step.request} hasEntrance={hasEntrance} />;
    case 'approved':
      return <ApprovedPage request={step.request} />;
    case 'rejected':
      return <RejectedPage request={step.request} hasEntrance={hasEntrance} />;
  }
}

/** Codes, waiting and the answer. They are one screen, because the backend decides which is next. */
export function JoinGymScreen(): ReactElement {
  const { joinStep } = useMembershipCard();
  const isMotionReduced = useReducedMotion();
  const isBack = useSharedValue(false);
  const [pageExit] = useState(() => createPageExit(isBack));
  const name = joinStep?.step ?? null;
  // The first page arrives with the slide of the router. Only later ones have their own.
  const [firstName, setFirstName] = useState(name);
  const [hasChanged, setHasChanged] = useState(false);
  if (firstName === null && name !== null) setFirstName(name);
  if (firstName !== null && name !== firstName && !hasChanged) setHasChanged(true);

  if (!joinStep) return <LoadingPage />;

  return (
    <View className="flex-1 bg-background">
      <Animated.View
        key={name}
        exiting={isMotionReduced ? undefined : pageExit}
        style={styles.page}
      >
        <JoinPage step={joinStep} hasEntrance={hasChanged} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
