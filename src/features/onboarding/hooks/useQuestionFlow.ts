import { createContext, type RefObject, useContext } from 'react';

import type { PageDirection } from '@/shared/theme/motion';
import type { ProfileAnswers, ProfileStep } from '@/features/profile';

/** What the open question lets the page around it do. */
export type QuestionControls = {
  /** Checks the answer, and goes on when it is fine. */
  submit: () => void;
  /** Saves a changed answer before going back, unless something is wrong with it. */
  keep: () => void;
};

export type QuestionFlow = {
  controls: RefObject<QuestionControls | null>;
  /** The backend has refused the answer to this question. */
  isRefused: boolean;
  /** Where the question slides in from. `null` for the first one. */
  direction: PageDirection | null;
  save: (answers: ProfileAnswers) => void;
  /** Opens another question to change its answer. */
  edit: (step: ProfileStep) => void;
  /** Saves the answer and opens the next question. `label` flies into the membership card. */
  finish: (answers: ProfileAnswers, label: string) => void;
};

export const QuestionFlowContext = createContext<QuestionFlow | null>(null);

export function useQuestionFlow(): QuestionFlow {
  const flow = useContext(QuestionFlowContext);
  if (!flow) throw new Error('useQuestionFlow needs the ProfileSetupScreen around it');
  return flow;
}
