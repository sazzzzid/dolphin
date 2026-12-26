import { type ReactElement, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';

import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Text } from '@/shared/components/ui';
import { CardPlace, useCardWidth } from '@/features/gym';
import { useFormatters } from '@/features/preferences';

import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { useQuestionFlow } from '../hooks/useQuestionFlow';
import { getAnswerText } from '../services/details.service';
import { getOpenStep, getSteps } from '../services/steps.service';
import { type ProfileStep, STEP_LABEL_KEY } from '../steps';
import { DetailRow, getFoldMs } from './DetailRow';

type DetailsPageProps = {
  onEdit: (step: ProfileStep) => void;
  onDone: () => void;
};

/** All answers in one list. "See my plan" folds them into the membership card. */
export function DetailsPage({ onEdit, onDone }: DetailsPageProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const { plainDate } = useFormatters();
  const { answers } = useProfileAnswers();
  const { controls, direction } = useQuestionFlow();
  const { normal: cardWidth } = useCardWidth();
  const isMotionReduced = useReducedMotion();
  const [isFolding, setIsFolding] = useState(false);
  const doneTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const steps = getSteps(answers);
  const foldMs = getFoldMs(steps.length);

  useEffect(() => () => clearTimeout(doneTimer.current), []);

  const seePlan = () => {
    if (isFolding) return;
    const openStep = getOpenStep(answers);
    if (openStep) {
      onEdit(openStep);
      return;
    }
    if (isMotionReduced) {
      onDone();
      return;
    }
    setIsFolding(true);
    doneTimer.current = setTimeout(onDone, foldMs);
  };

  useImperativeHandle(controls, () => ({ submit: seePlan, keep: () => {} }));

  const boxStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isFolding ? 0 : 1, { duration: foldMs }),
  }));

  return (
    <View className="flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="grow px-4 pb-4 pt-3"
      >
        <SlideIn order={0} direction={direction}>
          <Text variant="h1">{t('details.title')}</Text>
        </SlideIn>
        <SlideIn order={1} direction={direction}>
          <View className="mt-4 py-0.5">
            <Animated.View style={[StyleSheet.absoluteFill, boxStyle]}>
              <View className="flex-1 rounded-lg bg-surface" />
            </Animated.View>
            {steps.map((step, index) => (
              <DetailRow
                key={step}
                label={t(STEP_LABEL_KEY[step])}
                text={getAnswerText(step, answers, { t, plainDate })}
                index={index}
                rowCount={steps.length}
                isFolding={isFolding}
                onPress={() => onEdit(step)}
              />
            ))}
          </View>
        </SlideIn>
      </ScrollView>
      {isFolding ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <CardPlace width={cardWidth} />
        </View>
      ) : null}
    </View>
  );
}
