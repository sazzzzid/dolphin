import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { router, useIsFocused } from 'expo-router';
import {
  type EntryExitAnimationFunction,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { useForgetEarlierPages } from '@/shared/hooks';
import { createPageExit, type PageDirection } from '@/shared/theme/motion';

import type { ProfileAnswers } from '../schemas/profileSetup.schema';
import { getOpenStep, getStepAfter, getStepBefore, getSteps } from '../services/steps.service';
import type { ProfilePage, ProfileStep } from '../steps';
import { useProfileAnswers } from './useProfileAnswers';
import type { QuestionControls } from './useQuestionFlow';
import { useTapPause } from './useTapPause';

type ProfileSetup = {
  /** `null` on "Check your details" and on the plan. */
  step: ProfileStep | null;
  steps: ProfileStep[];
  /** `null` for the first page that was opened. */
  direction: PageDirection | null;
  /** How the old page leaves. */
  pageExit: EntryExitAnimationFunction;
  controls: RefObject<QuestionControls | null>;
  /** The answer on its way to the card. */
  flight: { id: number; label: string } | null;
  endFlight: () => void;
  finish: (added: ProfileAnswers, label: string) => void;
  edit: (step: ProfileStep) => void;
  showPlan: () => void;
  goHome: () => void;
  /** `null` on the first question. */
  goBack: (() => void) | null;
  handleContinue: () => void;
};

/** The way through profile setup: which page is next, also for Back and for changing an answer. */
export function useProfileSetup(page: ProfilePage): ProfileSetup {
  const isMotionReduced = useReducedMotion();
  const isFocused = useIsFocused();
  const forgetEarlierPages = useForgetEarlierPages();
  const { answers, save } = useProfileAnswers();
  const [direction, setDirection] = useState<PageDirection | null>(null);
  /** The question was opened from "Check your details", and returns there. */
  const [isEditing, setIsEditing] = useState(false);
  const [flight, setFlight] = useState<ProfileSetup['flight']>(null);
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
    tapPause.start();
    save(added);
    const next = { ...answers, ...added };
    // A changed goal or weight can need another target. Everything else returns to the list.
    const nextPage = (isEditing ? getOpenStep(next) : getStepAfter(step, next)) ?? 'details';
    if (isMotionReduced) {
      open(nextPage, 'forward');
      return;
    }
    setFlight((last) => ({ id: (last?.id ?? 0) + 1, label }));
    // One frame later, so building the next page doesn't hold up the start of the flight.
    requestAnimationFrame(() => open(nextPage, 'forward'));
  };

  const goBack = () => {
    if (!previousPage) return;
    controls.current?.keep();
    // Leaving a question that was opened from the list goes on to the list again.
    open(previousPage, previousPage === 'details' && step ? 'forward' : 'back');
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

  return {
    step,
    steps,
    direction,
    pageExit,
    controls,
    flight,
    endFlight: () => setFlight(null),
    finish,
    edit: (edited) => {
      setIsEditing(true);
      open(edited, 'back');
    },
    showPlan: () => open('plan', 'forward'),
    goHome: () => {
      router.navigate('/home');
      forgetEarlierPages();
    },
    goBack: previousPage ? goBack : null,
    handleContinue: () => {
      if (tapPause.isOver()) controls.current?.submit();
    },
  };
}
