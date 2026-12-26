import { type ComponentRef, createContext, type RefObject, useContext } from 'react';
import type { View } from 'react-native';

import type { CodeDraft } from '../services/codes.service';
import type { JoinStep, SendProblem } from '../services/joinRequest.service';
import type { CardMotion } from './useCardMotion';

export type CardHolder = {
  /** `null` until it is known. */
  name: string | null;
  /** How far profile setup is, as dots on the card. */
  doneCount: number;
  stepCount: number;
};

export type MembershipCard = {
  /** The view that the card lies in. Places on the card's pages are measured from it. */
  host: RefObject<ComponentRef<typeof View> | null>;
  motion: CardMotion;
  holder: CardHolder;
  /** Codes that were never sent are only shown where they can be typed. */
  showsDraft: boolean;
  setShowsDraft: (showsDraft: boolean) => void;
  draft: CodeDraft;
  /** Also takes back the last problem, because the codes have changed. */
  changeDraft: (change: (draft: CodeDraft) => CodeDraft) => void;
  problem: SendProblem | null;
  setProblem: (problem: SendProblem | null) => void;
  /** `null` until it is known whether there is a request. */
  joinStep: JoinStep | null;
  /** The gym approved the request while the user was looking, so there is something to celebrate. */
  isJustApproved: boolean;
  /** From "Send a new request" until it is sent. The old codes are filled in. */
  setTryingAgain: (isTryingAgain: boolean) => void;
};

export const MembershipCardContext = createContext<MembershipCard | null>(null);

/** The card that stays on screen while the pages under it change. */
export function useMembershipCard(): MembershipCard {
  const card = useContext(MembershipCardContext);
  if (!card) throw new Error('useMembershipCard needs a MembershipCardProvider');
  return card;
}
