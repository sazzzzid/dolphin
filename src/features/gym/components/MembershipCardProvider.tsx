import { type ComponentRef, type ReactElement, type ReactNode, useRef, useState } from 'react';
import { View } from 'react-native';

import { useCardMotion } from '../hooks/useCardMotion';
import { useJoinRequest } from '../hooks/useJoinRequest';
import { type CardHolder, MembershipCardContext } from '../hooks/useMembershipCard';
import { type CodeDraft, EMPTY_DRAFT } from '../services/codes.service';
import { type SendProblem, toJoinStep } from '../services/joinRequest.service';
import { MembershipCardLayer } from './MembershipCardLayer';

type MembershipCardProviderProps = { holder: CardHolder; children: ReactNode };

/**
 * Lies around all signed-in pages and draws the one membership card over them. It goes away with
 * them after signing out, so the next user starts with an empty card.
 */
export function MembershipCardProvider({
  holder,
  children,
}: MembershipCardProviderProps): ReactElement {
  const host = useRef<ComponentRef<typeof View>>(null);
  const cardMotion = useCardMotion();
  const { data: request, isPending } = useJoinRequest();
  const [draft, setDraft] = useState<CodeDraft>(EMPTY_DRAFT);
  const [problem, setProblem] = useState<SendProblem | null>(null);
  const [showsDraft, setShowsDraft] = useState(true);
  const [isTryingAgain, setIsTryingAgain] = useState(false);

  // Known in the same render as the answer, or the card would say "Member" before the stamp comes.
  const status = request?.status;
  const [lastStatus, setLastStatus] = useState(status);
  const [isJustApproved, setIsJustApproved] = useState(false);
  if (status !== lastStatus) {
    setLastStatus(status);
    setIsJustApproved(lastStatus === 'pending' && status === 'approved');
  }

  const changeDraft = (change: (draft: CodeDraft) => CodeDraft) => {
    setDraft(change);
    setProblem(null);
  };

  const setTryingAgain = (isAgain: boolean) => {
    // After a restart the app only knows the codes from the request.
    if (isAgain && request) {
      const { gymCode, memberCode } = request;
      changeDraft(() => ({ gymCode, memberCode, activeField: 'memberCode' }));
    }
    setIsTryingAgain(isAgain);
  };

  return (
    <MembershipCardContext
      value={{
        host,
        motion: cardMotion,
        holder,
        showsDraft,
        setShowsDraft,
        draft,
        changeDraft,
        problem,
        setProblem,
        joinStep: isPending ? null : toJoinStep(request ?? null, isTryingAgain),
        isJustApproved,
        setTryingAgain,
      }}
    >
      <View ref={host} collapsable={false} className="flex-1">
        {children}
        <MembershipCardLayer />
      </View>
    </MembershipCardContext>
  );
}
