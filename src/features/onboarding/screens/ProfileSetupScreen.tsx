import { type ReactElement, useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';

import { router, useIsFocused } from 'expo-router';
import Animated, { useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAvoider } from '@/shared/components/layout/KeyboardAvoider';
import { Button } from '@/shared/components/ui';
import { createPageExit, type PageDirection } from '@/shared/theme/motion';
import { useForgetEarlierPages } from '@/shared/hooks';
import { useCardEffects } from '@/features/gym';

import { DetailsPage } from '../components/DetailsPage';
import { FlyingAnswer } from '../components/FlyingAnswer';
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
import { PlanPage } from '../components/PlanPage';
import { SetupHeader } from '../components/SetupHeader';
import { SMALL_CARD_WIDTH } from '../constants';
import { useProfileAnswers } from '../hooks/useProfileAnswers';
import { type QuestionControls, QuestionFlowContext } from '../hooks/useQuestionFlow';
import { useTapPause } from '../hooks/useTapPause';
import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { getOpenStep, getStepAfter, getStepBefore, getSteps } from '../services/steps.service';
import type { ProfilePage, ProfileStep } from '../steps';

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
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isMotionReduced = useReducedMotion();
  const isFocused = useIsFocused();
  const { pulse: pulseCard } = useCardEffects();
  const forgetEarlierPages = useForgetEarlierPages();
  const { isLoaded, answers, save } = useProfileAnswers();
  const [direction, setDirection] = useState<PageDirection | null>(null);
  /** The question was opened from "Check your details", and returns there. */
  const [isEditing, setIsEditing] = useState(false);
  const [flight, setFlight] = useState<{ id: number; label: string } | null>(null);
  const isBack = useSharedValue(false);
  const [pageExit] = useState(() => createPageExit(isBack));
  const controls = useRef<QuestionControls>(null);
  const tapPause = useTapPause();

  const steps = getSteps(answers);
  const step = page === 'details' || page === 'plan' ? null : page;

  const getPreviousPage = (): ProfilePage | null => {
    if (page === 'plan' || (step && isEditing)) return 'details';
    return step ? getStepBefore(step, answers) : (steps.at(-1) ?? null);
  };
  const previousPage = getPreviousPage();

  const open = (next: ProfilePage, nextDirection: PageDirection) => {
    tapPause.start();
    isBack.set(nextDirection === 'back');
    setDirection(nextDirection);
    if (next === 'details') setIsEditing(false);
    router.setParams({ step: next });
  };

  const finish = (added: ProfileAnswers, label: string) => {
    if (!step) return;
    save(added);
    if (!isMotionReduced) setFlight((last) => ({ id: (last?.id ?? 0) + 1, label }));
    const next = { ...answers, ...added };
    // A changed goal or weight can need another target. Everything else returns to the list.
    open((isEditing ? getOpenStep(next) : getStepAfter(step, next)) ?? 'details', 'forward');
  };

  const showPlan = () => open('plan', 'forward');

  const edit = (edited: ProfileStep) => {
    setIsEditing(true);
    open(edited, 'back');
  };

  const goBack = () => {
    if (!previousPage) return;
    controls.current?.keep();
    // Leaving a question that was opened from the list goes on to the list again.
    open(previousPage, previousPage === 'details' && step ? 'forward' : 'back');
  };

  const goHome = () => {
    router.navigate('/home');
    forgetEarlierPages();
  };

  const handleContinue = () => {
    if (tapPause.isOver()) controls.current?.submit();
  };

  const handleHardwareBack = useEffectEvent(() => {
    goBack();
    // On the first question, the router goes back to the page before.
    return previousPage !== null;
  });
  useEffect(() => {
    if (!isFocused) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      handleHardwareBack(),
    );
    return () => subscription.remove();
  }, [isFocused]);

  if (page === 'plan') {
    return (
      <View className="flex-1 bg-background">
        {isLoaded ? <PlanPage hasEntrance={direction !== null} onDone={goHome} /> : null}
      </View>
    );
  }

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
        onBack={previousPage ? goBack : undefined}
      />
      <KeyboardAvoider>
        <QuestionFlowContext value={{ controls, direction, save, finish }}>
          <View className="flex-1">
            {isLoaded ? (
              <Animated.View
                key={page}
                exiting={isMotionReduced ? undefined : pageExit}
                style={styles.page}
              >
                {step ? null : <DetailsPage onEdit={edit} onDone={showPlan} />}
                {step === 'name' ? <NameQuestion gymRecordName={gymRecordName} /> : null}
                {Question ? <Question /> : null}
              </Animated.View>
            ) : null}
          </View>
        </QuestionFlowContext>
        <View className="px-4 pb-2 pt-3">
          <Button title={step ? 'Continue' : 'See my plan'} onPress={handleContinue} />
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
            setFlight(null);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
