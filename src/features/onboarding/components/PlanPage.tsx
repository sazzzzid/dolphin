import { type ReactElement, useEffect, useEffectEvent, useState } from 'react';
import { View } from 'react-native';

import { SlideIn } from '@/shared/components/layout/SlideIn';
import { Button, Text } from '@/shared/components/ui';
import { formatShortDate } from '@/shared/utils';
import { CardPage, useCardEffects, useCardLabel, useCardWidth } from '@/features/gym';

import { EXPERIENCE_TITLE, GOAL_TITLE } from '../answerTexts';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { getFirstName, hasWeightTarget } from '../services/steps.service';
import { formatWeight, planWeight } from '../services/weight.service';

type PlanRowProps = { number: string; title: string; text: string };

function PlanRow({ number, title, text }: PlanRowProps): ReactElement {
  return (
    <View
      accessible
      accessibilityLabel={`${number} ${title}. ${text}`}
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

type PlanPageProps = {
  /** Off when the page is opened directly. */
  hasEntrance: boolean;
  onDone: () => void;
};

/** What comes out of the answers. The calories join it once their formula is decided. */
export function PlanPage({ hasEntrance, onDone }: PlanPageProps): ReactElement {
  const { answers } = useProfileAnswers();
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
      header={
        <SlideIn order={0} direction={direction}>
          <Text variant="h1" className="pb-6 pt-2">
            {firstName ? `Your plan is ready, ${firstName}` : 'Your plan is ready'}
          </Text>
        </SlideIn>
      }
      footer={
        <View className="px-4 pb-2 pt-3">
          <Button title="Go to Home" onPress={onDone} />
        </View>
      }
    >
      <View className="pt-6">
        {trainingDays && workoutMinutes && goal && experience ? (
          <SlideIn order={1} direction={direction}>
            <PlanRow
              number={`${trainingDays} × ${workoutMinutes}`}
              title="days × minutes"
              text={`${GOAL_TITLE[goal]}, ${EXPERIENCE_TITLE[experience].toLowerCase()} level`}
            />
          </SlideIn>
        ) : null}
        {hasWeightTarget(answers) && weightKg && targetWeightKg && weeklyPaceKg ? (
          <SlideIn order={2} direction={direction}>
            <PlanRow
              number={formatWeight(targetWeightKg)}
              title={`kg by ${formatShortDate(planWeight({ weightKg, targetWeightKg, weeklyPaceKg }, now).date)}`}
              text={`${weeklyPaceKg} kg a week`}
            />
          </SlideIn>
        ) : null}
      </View>
    </CardPage>
  );
}
