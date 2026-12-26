import { type ReactElement, useEffect, useEffectEvent, useState } from 'react';
import { View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Button, Text } from '@/shared/components/ui';
import { CardPage, useCardEffects, useCardLabel, useCardWidth } from '@/features/gym';
import { useFormatters } from '@/features/preferences';
import { type Experience, hasWeightTarget, useProfile } from '@/features/profile';

import { GOAL_TITLE_KEY } from '../answerTexts';
import { getFirstName } from '../services/name.service';
import { formatWeight, planWeight } from '../services/weight.service';
import { SaveStatus } from './SaveStatus';

import type { TextKey } from '../types/text.types';

type PlanRowProps = { number: string; title: string; text: string };

function PlanRow({ number, title, text }: PlanRowProps): ReactElement {
  const { t } = useTranslation(['onboarding']);
  return (
    <View
      accessible
      accessibilityLabel={t('plan.rowLabel', { number, title, text })}
      className="min-h-24 flex-row flex-wrap items-center gap-x-4 border-b border-border py-2"
    >
      <Text variant="display" accessibilityRole="none" className="min-w-36">
        {number}
      </Text>
      <View className="min-w-32 flex-1">
        <Text className="font-semibold">{title}</Text>
        <Text variant="bodySm" className="text-foreground-secondary">
          {text}
        </Text>
      </View>
    </View>
  );
}

const LEVEL_KEY = {
  beginner: 'plan.beginner',
  intermediate: 'plan.intermediate',
  advanced: 'plan.advanced',
} as const satisfies Record<Experience, TextKey>;

type PlanPageProps = {
  /** Off when the page is opened directly. */
  hasEntrance: boolean;
  onDone: () => void;
};

/** What comes out of the answers. The calories join it once their formula is decided. */
export function PlanPage({ hasEntrance, onDone }: PlanPageProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'units']);
  const { shortDate } = useFormatters();
  const { answers } = useProfile();
  const cardLabel = useCardLabel();
  const { normal: cardWidth } = useCardWidth();
  const { shine } = useCardEffects();
  const [now] = useState(() => new Date());
  const direction = hasEntrance ? 'forward' : null;
  const firstName = getFirstName(answers.name);
  const { goal, experience, trainingDays, workoutMinutes } = answers;
  const { weightKg, targetWeightKg, weeklyPaceKg } = answers;

  const shineOnce = useEffectEvent(shine);
  useEffect(() => shineOnce(), []);

  return (
    <CardPage
      cardWidth={cardWidth}
      cardLabel={cardLabel}
      showsDraft={false}
      leavesAtOnce
      header={
        <SlideIn order={0} direction={direction}>
          <Text variant="h1" className="pb-6 pt-2">
            {firstName ? t('plan.titleWithName', { name: firstName }) : t('plan.title')}
          </Text>
        </SlideIn>
      }
      footer={
        <View className="px-4 pb-2 pt-3">
          <SaveStatus />
          <Button title={t('plan.goHome')} onPress={onDone} />
        </View>
      }
    >
      <View className="pt-6">
        {trainingDays && workoutMinutes && goal && experience ? (
          <SlideIn order={1} direction={direction}>
            <PlanRow
              number={t('plan.workouts', { days: trainingDays, minutes: workoutMinutes })}
              title={t('plan.workoutsUnit')}
              text={t(LEVEL_KEY[experience], { goal: t(GOAL_TITLE_KEY[goal]) })}
            />
          </SlideIn>
        ) : null}
        {hasWeightTarget(answers) && weightKg && targetWeightKg && weeklyPaceKg ? (
          <SlideIn order={2} direction={direction}>
            <PlanRow
              number={formatWeight(targetWeightKg)}
              title={t('plan.targetDate', {
                date: shortDate(planWeight({ weightKg, targetWeightKg, weeklyPaceKg }, now).date),
              })}
              text={t('question.target.paceValue', {
                weight: t('units:value.kg', { value: weeklyPaceKg }),
              })}
            />
          </SlideIn>
        ) : null}
      </View>
    </CardPage>
  );
}
