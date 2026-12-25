import { useEffect, useRef, useState } from 'react';

import type { UseMutationResult } from '@tanstack/react-query';

import { toAppError } from '@/core/errors';

import { RESEND_BLOCKED_SEC, RESEND_COOLDOWN_SEC } from '../constants';
import type { EmailRequest } from '../schemas/auth.schema';
import { type ResendProblem, toResendProblem } from '../services/authErrors.service';
import { useCountdown } from './useCountdown';

export type ResendLink = {
  /** `blocked` means the backend refuses more links for now. */
  status: 'idle' | 'sending' | 'sent' | 'blocked' | 'failed';
  /** True from the first link on, also while another one is being sent. */
  hasSentLink: boolean;
  problem: ResendProblem | null;
  /** Until another link can be sent. */
  secondsLeft: number;
  sendLink: () => void;
};

/** What the link in the email is for. */
export type LinkKind = 'verification' | 'reset';

/** The request that emails a link: `useResendVerification` or `useForgotPassword`. */
export type LinkRequest = UseMutationResult<void, Error, EmailRequest>;

/** Sends new links, and waits as long as the backend asks between them. */
export function useResendLink(email: string, request: LinkRequest): ResendLink {
  const { mutate, reset, error, isPending, isSuccess } = request;
  const { secondsLeft, start } = useCountdown();
  const [hasSentLink, setHasSentLink] = useState(false);
  const isSending = useRef(false);
  const appError = error ? toAppError(error) : null;

  // The parent owns the request, so without this an old result would show when the user returns.
  useEffect(() => () => reset(), [reset]);

  const sendLink = () => {
    // A second link would cancel the first, so a fast double tap must send only one.
    if (isSending.current) return;
    isSending.current = true;
    mutate(
      { email },
      {
        onSuccess: () => {
          start(RESEND_COOLDOWN_SEC);
          setHasSentLink(true);
        },
        onError: (failure) => {
          const { code, options } = toAppError(failure);
          if (code === 'RATE_LIMITED') start(options.retryAfterSec ?? RESEND_BLOCKED_SEC);
        },
        onSettled: () => {
          isSending.current = false;
        },
      },
    );
  };

  const getStatus = (): ResendLink['status'] => {
    if (isPending) return 'sending';
    if (isSuccess) return 'sent';
    if (appError?.code === 'RATE_LIMITED') return secondsLeft > 0 ? 'blocked' : 'idle';
    return appError ? 'failed' : 'idle';
  };
  const status = getStatus();

  return {
    status,
    hasSentLink,
    problem:
      appError && (status === 'blocked' || status === 'failed') ? toResendProblem(appError) : null,
    secondsLeft,
    sendLink,
  };
}
