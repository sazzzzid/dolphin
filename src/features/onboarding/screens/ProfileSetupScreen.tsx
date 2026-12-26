import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAvoider } from '@/shared/components/layout/KeyboardAvoider';
import { Button } from '@/shared/components/ui';
import { useCardEffects } from '@/features/gym';
import { type ProfileStep, STEP_ANSWERS, useProfile } from '@/features/profile';

import { DetailsPage } from '../components/DetailsPage';
import { FlyingAnswer } from '../components/FlyingAnswer';
import { PlanPage } from '../components/PlanPage';
import { SaveStatus } from '../components/SaveStatus';
import { SetupHeader } from '../components/SetupHeader';
import { SMALL_CARD_WIDTH } from '../constants';
import { useProfileSetup } from '../hooks/useProfileSetup';
import { QuestionFlowContext } from '../hooks/useQuestionFlow';
import { ActivityQuestion } from '../questions/ActivityQuestion';
import { BirthDateQuestion } from '../questions/BirthDateQuestion';
import { ExperienceQuestion } from '../questions/ExperienceQuestion';
import { GoalQuestion } from '../questions/GoalQuestion';
import { HealthQuestion } from '../questions/HealthQuestion';
import { HeightQuestion } from '../questions/HeightQuestion';
import { InterestsQuestion } from '../questions/InterestsQuestion';
import { NameQuestion } from '../questions/NameQuestion';
import { SexQuestion } from '../questions/SexQuestion';
import { TargetQuestion } from '../questions/TargetQuestion';
import { TrainingDaysQuestion } from '../questions/TrainingDaysQuestion';
import { WeightQuestion } from '../questions/WeightQuestion';
import { WorkoutLengthQuestion } from '../questions/WorkoutLengthQuestion';
import { hasPossibleTarget } from '../services/weight.service';

import type { ReactElement } from 'react';
import type { ProfilePage } from '../steps';

/** `name` is separate, because it also gets the name from the gym. */
const QUESTION: Record<Exclude<ProfileStep, 'name'>, () => ReactElement> = {
  goal: GoalQuestion,
  'birth-date': BirthDateQuestion,
  sex: SexQuestion,
  height: HeightQuestion,
  weight: WeightQuestion,
  target: TargetQuestion,
  experience: ExperienceQuestion,
  'training-days': TrainingDaysQuestion,
  'workout-length': WorkoutLengthQuestion,
  activity: ActivityQuestion,
  interests: InterestsQuestion,
  health: HealthQuestion,
};

const SIDE_SPACE = 16;
/** From the bottom of the page to the middle of the answer, and from the top to that of the card. */
const FLIGHT_START = 102;
const FLIGHT_END = 28;

type ProfileSetupScreenProps = {
  page: ProfilePage;
  /** The name in the gym's record. `null` when there is no record, such as after skipping. */
  gymRecordName: string | null;
};

/**
 * All questions of profile setup, then "Check your details" and the plan. They are one screen, so the
 * card, the progress and the button stay while only the question changes.
 */
export function ProfileSetupScreen({ page, gymRecordName }: ProfileSetupScreenProps): ReactElement {
  const { t } = useTranslation(['onboarding', 'common']);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isMotionReduced = useReducedMotion();
  const { pulse: pulseCard } = useCardEffects();
  const { answers, refused, save } = useProfile();
  const setup = useProfileSetup(page);
  const { step, steps, direction, pageExit, controls, flight, finish } = setup;

  if (page === 'plan') {
    return (
      <View className="flex-1 bg-background">
        <PlanPage hasEntrance={direction !== null} onDone={setup.goHome} />
      </View>
    );
  }

  const isRefused = step !== null && STEP_ANSWERS[step].some((key) => refused[key] !== undefined);
  const { goal, weightKg } = answers;
  const getButtonTitle = () => {
    if (!step) return t('seePlan');
    const isDeadEnd =
      step === 'target' && goal && weightKg !== undefined && !hasPossibleTarget(goal, weightKg);
    return isDeadEnd ? t('question.target.changeGoal') : t('common:continue');
  };
  const Question = step && step !== 'name' ? QUESTION[step] : null;

  return (
    <View
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      className="flex-1 bg-background"
    >
      <SetupHeader
        // The list of details is the last step.
        step={step ? steps.indexOf(step) + 1 : steps.length + 1}
        stepCount={steps.length + 1}
        onBack={setup.goBack}
      />
      <KeyboardAvoider>
        <QuestionFlowContext
          value={{ controls, isRefused, direction, save, edit: setup.edit, finish }}
        >
          <View className="flex-1">
            <Animated.View
              key={page}
              exiting={isMotionReduced ? undefined : pageExit}
              style={styles.page}
            >
              {step ? null : <DetailsPage onEdit={setup.edit} onDone={setup.showPlan} />}
              {step === 'name' ? <NameQuestion gymRecordName={gymRecordName} /> : null}
              {Question ? <Question /> : null}
            </Animated.View>
          </View>
        </QuestionFlowContext>
        <View className="px-4 pb-2 pt-3">
          {step ? null : <SaveStatus />}
          <Button title={getButtonTitle()} onPress={setup.handleContinue} />
        </View>
      </KeyboardAvoider>
      {flight ? (
        <FlyingAnswer
          key={flight.id}
          label={flight.label}
          target={{
            x: width / 2 - SIDE_SPACE - SMALL_CARD_WIDTH / 2,
            y: insets.top + FLIGHT_END - (height - FLIGHT_START),
          }}
          onArrive={() => {
            pulseCard();
            setup.endFlight();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
